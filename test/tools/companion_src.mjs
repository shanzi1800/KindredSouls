// ═══════════════════════════════════════════════════════════════════════
// 🧠 E166.2（主公军令 2026-12-10）：灵宠大脑自 server.js 纯搬家至 companion/ 后的「拼合源码」读取助手。
//
//   背景：大量闸门按「函数名 / 字面量 / 相对位置 / 路由起点窗口」锚定 server 源码文本。灵宠段搬家后，
//         源码物理上分布在 server.js ＋ companion/*.mjs 两处；本助手按原挂载位置把 companion 的函数体
//         回填进 server.js 文本，得到与搬家前版式一致的只读视图（函数体逐字未变，见 companion/ 各文件头注释）。
//   用法：const s = readServerWithCompanion();   // 替代 readFileSync(..., 'server.js')
//   注意：本助手仅供源码文本断言使用；行为级断言仍应直接 import 被测模块。
// ═══════════════════════════════════════════════════════════════════════
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spliceBilling } from './billing_src.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEF_FILES = ['chatContext.mjs', 'personaVoice.mjs', 'llmStream.mjs', 'senseMemory.mjs'];
const ROUTES_FILE = 'routes.mjs';
const BEGIN = '// @companion-body-begin';
const END = '// @companion-body-end';
const FACTORY_LINE = 'const companion = createCompanionModule(';
const MOUNT_RE = /^app\.\w+\('[^']+', companion\.(\w+)\);$/;

function bodyLines(file) {
  const lines = fs.readFileSync(path.join(ROOT, 'companion', file), 'utf8').split('\n');
  const b = lines.indexOf(BEGIN), e = lines.indexOf(END);
  if (b < 0 || e < 0 || e <= b) throw new Error(`companion/${file} 缺少 @companion-body 标记`);
  return lines.slice(b + 1, e);
}

/** 具名处理器源码行：自 `async function NAME(req, res) {` 起，至其后首个顶格 `}` 止 */
function handlerLines(routeBody, name) {
  const open = `async function ${name}(req, res) {`;
  const i = routeBody.indexOf(open);
  if (i < 0) return null;
  let j = i + 1;
  while (j < routeBody.length && routeBody[j] !== '}') j++;
  return j < routeBody.length ? routeBody.slice(i, j + 1) : null;
}

/** @returns {string} server.js 文本，其中已按原位回填 companion/ 的函数体 */
export function readServerWithCompanion() {
  const server = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  const defs = DEF_FILES.flatMap(bodyLines);
  const routeBody = bodyLines(ROUTES_FILE);
  const handlers = new Map();
  const used = new Set();
  for (const m of server.matchAll(new RegExp(MOUNT_RE.source, 'gm'))) {
    const name = m[1];
    const src = handlerLines(routeBody, name);
    if (!src) throw new Error(`companion/${ROUTES_FILE} 未找到处理器 ${name}`);
    handlers.set(name, src);
    used.add(name);
  }
  // 路由文件中的非处理器行（注释 / 顶层常量）：保持其在文件内的相对次序，回填于装配点
  const rest = [];
  let inHandler = false;
  for (const line of routeBody) {
    if (inHandler) { if (line === '}') inHandler = false; continue; }
    if (/^async function \w+\(req, res\) \{$/.test(line)) { inHandler = true; continue; }
    rest.push(line);
  }
  const out = [];
  for (const line of server.split('\n')) {
    if (line.startsWith(FACTORY_LINE)) out.push(...defs, ...rest);
    const m = line.match(MOUNT_RE);
    if (m) out.push(line, ...handlers.get(m[1])); else out.push(line);
  }
  if (handlers.size === 0 || used.size !== handlers.size) throw new Error('companion 路由挂载行与处理器不匹配');
  // 💳 E166.3：收款/权益代码随后亦纯搬家至 billing/，此处一并按原位回填 ⇒ 本视图＝「搬家前的完整 server.js」
  return spliceBilling(out).join('\n');
}
