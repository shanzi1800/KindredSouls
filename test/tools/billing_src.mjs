// ═══════════════════════════════════════════════════════════════════════
// 💳 E166.3（主公军令 2026-12-10）：收款与权益代码自 server.js 纯搬家至 billing/ 后的「拼合源码」读取助手。
//
//   背景：大量闸门按「函数名 / 字面量 / 相对位置 / 路由起点窗口」锚定 server 源码文本。收款段搬家后，
//         源码物理上分布在 server.js ＋ billing/*.mjs 两处；本助手按原位置把 billing/ 的代码段回填进
//         server.js 文本，得到与搬家前版式一致的只读视图（函数体逐字未变，见 billing/ 各文件头注释）。
//   规则：server.js 中每个 `// @billing-anchor:<gap>` 行回填该 gap 内「首个路由处理器之前」的全部代码段；
//         `app.xxx('...', billing.xxxHandler)` 挂载行回填其处理器（还原为匿名注册的原文）及其后的代码段。
//   用法：const s = readServerWithBilling();   // 替代 readFileSync(..., 'server.js')
//   注意：本助手仅供源码文本断言使用；行为级断言仍应直接 import 被测模块。
// ═══════════════════════════════════════════════════════════════════════
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BILLING_FILES = ['entitlements.mjs', 'webhook.mjs', 'checkout.mjs'];
const ANCHOR_RE = /^\/\/ @billing-anchor:(\w+) /;
const MOUNT_RE = /^(.*), billing\.(\w+)\);$/;

/** @returns {Map<string, {kind:'chunk'|'handler', gap:string, lines:string[], name?:string}>} segId → 段 */
function readSegments() {
  const segs = new Map();
  for (const file of BILLING_FILES) {
    const lines = fs.readFileSync(path.join(ROOT, 'billing', file), 'utf8').split('\n');
    let cur = null;
    for (const line of lines) {
      let m = line.match(/^\/\/ @billing-seg (\S+)$/);
      if (m) { cur = { kind: 'chunk', gap: m[1].split('.')[0], lines: [] }; segs.set(m[1], cur); continue; }
      m = line.match(/^\/\/ @billing-handler (\S+)$/);
      if (m) { cur = { kind: 'handler', gap: m[1].split('.')[0], lines: [] }; segs.set(m[1], cur); continue; }
      m = line.match(/^\/\/ @billing-(?:seg|handler)-end (\S+)$/);
      if (m) {
        if (!cur || !segs.get(m[1])) throw new Error(`billing/${file}：分段结束标记与开始标记不配对（${m[1]}）`);
        cur = null; continue;
      }
      if (cur) {
        if (cur.kind === 'handler' && cur.lines.length === 0) {
          const h = line.match(/^async function (\w+)\(req, res\) \{$/);
          if (!h) throw new Error(`billing/${file}：处理器首行形态异常：${line}`);
          cur.name = h[1];
        }
        cur.lines.push(line);
      }
    }
    if (cur) throw new Error(`billing/${file}：分段标记未闭合`);
  }
  return segs;
}

/** 处理器原文：还原为 server.js 抽离前的匿名注册形态 `app.xxx('…', async (req, res) => { … });` */
function handlerLines(seg, mountLine) {
  const m = mountLine.match(MOUNT_RE);
  if (!m || m[2] !== seg.name) throw new Error(`挂载行与处理器不匹配：${mountLine}`);
  const body = seg.lines.slice(1, -1);
  if (seg.lines[seg.lines.length - 1] !== '}') throw new Error(`处理器 ${seg.name} 末行应为 }`);
  return [`${m[1]}, async (req, res) => {`, ...body, '});'];
}

/** 把 billing/ 的代码段按原位置回填进 server.js 文本行数组 */
export function spliceBilling(serverLines) {
  const segs = readSegments();
  const byGap = new Map();
  for (const [id, seg] of segs) {
    if (!byGap.has(seg.gap)) byGap.set(seg.gap, []);
    byGap.get(seg.gap).push({ id, ...seg });
  }
  // 段序以分段编号为准（按原 server.js 位置编号），与文件遍历顺序无关
  for (const list of byGap.values()) list.sort((a, b) => Number(a.id.split('.')[1]) - Number(b.id.split('.')[1]));
  const out = [];
  const used = new Set();
  let gap = null;      // 当前 gap（由锚点行开启）
  let cursor = 0;      // 当前 gap 内下一个待回填的分段下标
  const emitChunks = (list) => {
    while (cursor < list.length && list[cursor].kind === 'chunk') {
      out.push(...list[cursor].lines); used.add(list[cursor].id); cursor++;
    }
  };
  for (const line of serverLines) {
    const a = line.match(ANCHOR_RE);
    if (a) {
      gap = a[1]; cursor = 0;
      const list = byGap.get(gap);
      if (!list) throw new Error(`billing/ 中没有 ${gap} 的代码段`);
      emitChunks(list);
      out.push(line);
      continue;
    }
    if (MOUNT_RE.test(line)) {
      if (!gap) throw new Error(`挂载行之前缺少 @billing-anchor：${line}`);
      const list = byGap.get(gap);
      const idx = list.findIndex((s) => s.kind === 'handler' && line.endsWith(`billing.${s.name});`));
      if (idx < 0) throw new Error(`billing/ 中没有挂载行对应的处理器：${line}`);
      if (idx < cursor) throw new Error(`挂载行顺序与 billing/ 分段顺序不一致：${line}`);
      for (let i = cursor; i < idx; i++) {
        if (list[i].kind === 'handler') throw new Error(`处理器 ${list[i].name} 在 server.js 中缺少挂载行`);
        out.push(...list[i].lines); used.add(list[i].id);
      }
      out.push(...handlerLines(list[idx], line)); used.add(list[idx].id);
      cursor = idx + 1;
      emitChunks(list);
      continue;
    }
    out.push(line);
  }
  const missing = [...segs.keys()].filter((id) => !used.has(id));
  if (missing.length) throw new Error(`billing/ 中有代码段未在 server.js 找到回填位置：${missing.join(', ')}`);
  return out;
}

/** @returns {string} server.js 文本，其中已按原位回填 billing/ 的代码段（路由还原为匿名注册原文） */
export function readServerWithBilling() {
  return spliceBilling(fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8').split('\n')).join('\n');
}
