// ═══════════════════════════════════════════════════════════════════════
// 🛡️ V477b: 年报「真流式」回归闸门
// 事故背景: 2026-09-30 大叔复测 1989 盘年报 —— 「不是流式输出，等了 50 多秒一次性生成」。
// 根因: /api/wealth-oracle/stream 的 yearly/once MISS 分支走 V411 遗留方案
//   「callAI 非流式生成完整篇 → _safeChunk 分块批量推流」——
//   实测 fresh 生成时首块 42.9s 才到，76 个块全挤在最后 0.6 秒同一批到达，
//   浏览器一次渲染 → 观感等同命中缓存。
// 本测试: 源码级结构断言(真流式通道存在 + 无二次全量推流 + 通道纪律 + 缓存 key 一致)，
//   并附【注入缺陷自测】证明闸门确实会红(从不报警的闸门等于没有闸门)。
// ═══════════════════════════════════════════════════════════════════════
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf-8');

/** 截取年报/一次性报告 MISS 生成分支(V477b 标记 → V475 三掷全败留痕) */
function yearlyBranch() {
  const start = serverSrc.indexOf('V477b: 非月报(yearly/once) MISS');
  const end = serverSrc.indexOf('[V475] ❌❌ 年报三次生成均未过完整度闸门');
  assert.ok(start > 0, '未找到 V477b 年报真流式分支标记');
  assert.ok(end > start, '未找到 V475 完整度闸门收尾标记(分支被破坏?)');
  return serverSrc.slice(start, end);
}

// ── 判据(抽成纯函数，便于注入缺陷自测) ──
const isTrueStream = (b) => /stream:\s*true/.test(b) && /_yrStreamed/.test(b) && /_yrEmit\(/.test(b);
const hasSecondBatchEmit = (b) => /const _chunks = _safeChunk/.test(b);
const channelOrder = (b) => [
  b.indexOf('完整度体检 #1(DeepSeek)'),
  b.indexOf('完整度体检 #2(DeepSeek高温)'),
  b.indexOf('完整度体检 #3(Gemini后备)'),
];

test('① 年报 MISS 必须走真流式(DeepSeek SSE stream:true + 逐块推送)', () => {
  const b = yearlyBranch();
  assert.ok(/stream:\s*true/.test(b), '年报分支缺少 stream:true —— 已回退为「假流式」(全文生成完再批量推流)');
  assert.ok(/_yrStreamed/.test(b), '年报分支缺少 _yrStreamed 真流式标记');
  assert.ok(/_yrEmit\(/.test(b), '年报分支缺少逐块推送 _yrEmit');
  assert.ok(/getReader\(\)/.test(b), '年报分支缺少 SSE reader(未逐块消费上游流)');
});

test('② 年报 MISS 不得复发「生成完再全量二次推流」(会导致前端全文复读)', () => {
  const b = yearlyBranch();
  assert.ok(!hasSecondBatchEmit(b),
    "年报分支复发旧结构 `const _chunks = _safeChunk(...)` 全量二次推流 —— 会与真流式叠加成全文复读");
});

test('③ 通道纪律: 年报重试链必须 DeepSeek#1 → DeepSeek#2 → Gemini(末位后备)', () => {
  const [i1, i2, ig] = channelOrder(yearlyBranch());
  assert.ok(i1 > 0 && i2 > i1 && ig > i2,
    `通道顺序违规: DeepSeek#1=${i1} DeepSeek#2=${i2} Gemini=${ig} —— 必须依次递增(Gemini 只做末位后备)`);
});

// 🛠️ V479: 缓存版本基线 —— 每次 bump 后同步上调, 不允许回退(回退=毒缓存复用)。
//   早先写死 `wealth:v4\d\d:` + strictEqual(v480) → 每次正常 bump 都假红一次(闸门成了绊脚石);
//   改为「同版本一致 + 不低于已发布基线」, 既守「输出链变更必须 bump」, 又不因 bump 假红。
const MIN_CACHE_VER = 545;   // 🛡️ E30: clear-cache 双端点强鉴权（架构加固战）—— `POST /api/debug-clear-cache` 与 `GET /api/clear-cache/...` 曾**零鉴权**暴露（任意外部者可脚本遍历清空付费用户缓存 ⇒ 缓存命中率坍塌 / 缓存投毒 / 倒逼重调 LLM 烧钱）；现两处入口统一挂 `e30AdminGuard`：校验 `x-admin-token` 或 `Authorization: Bearer <key>`，与 `process.env.DEBUG_ADMIN_KEY`（回落 `ADMIN_TOKEN`）**常量时间**（`timingSafeEqual`）比对，未配置 / 未携带 / 不匹配一律 401 且**先于任何 DB/缓存读写**返回（🔴 fail-closed）。纯防御性加锁不改输出链，但版本线须一致可追踪 ⇒ 一并前移。（上版 v539 = E29 ZH 模板净化 + 全链真值加锁）｜🛡️ E29: ZH 模板净化 + 全链真值加锁 —— ① ZH 模板由「V99n 五语合体遗留文件」净化为纯中文单语 + 唯一锚点 `[__SWISSEPH_FACT_SHEET__]`（并入 E27 动态 FactSheet 锚点路径；旧 FACT_START/FACT_END 双标记对 zh 惰性）② `buildPeakTruthBlock`（年报 system 层）逐月列引擎实算 peak reason，禁 LLM 自创相位 ③ `buildSunWeekBlock`（月报）周级太阳宫位真值 ④ `assertNatalCoverage` + `buildNatalAnchors` Chapitre I 全覆盖规则（Mars 漏写）⑤ `_L10N_OR` 六语连接词。（上版 v538 = E28 前端渲染层 reportType 门控归位）｜历史溯源：E25/P2: 法语年报管道归位（A/C/D 三处纯代码级修补，不碰 Prompt 模板）—— ① A 字段名对齐：`v69_client.js` 两处消费点改读引擎真值结构 `{ dates, window_days, reason }`（原读 `.date/.type/.sign` ⇒ 注入给 LLM 的字面为 `undefined (undefined in undefined)`）+ `server.js` 流式月报 peak 块第三消费点同源修复（原 `(pw.date||'')/(pw.type||'收入高峰')` 兜底把缺陷伪装成静默空壳 `★ 峰值窗口:(收入高峰 in )`）② C 法语宫位漂移锁缺口：`_frClaimOf` 改接单一真源 `_FR_HOUSE_ANY`（原自搓 `/Maison\s*(\d+)/i` 只认 `Maison 9`，`9ème Maison` 恒 null ⇒ 宫位漂移全逃逸）+ `_FR_HOUSE_ANY` 序数后缀补 `er/ère/ere/re/nde/nd`③ D 星历日期门禁射程由 es/en/zh 扩至 **fr/th/vi**（原三语零日期兜底 ⇒ 采信 EN prompt 硬编码事实表）+ `fmtDate` 补 fr/th/vi 原生语序回写（原 `else` 分支对一切非 es/zh 回写英文序）+ 附带修复 **es 月表 off-by-one**（`_EPHEM_DAYMON.es` 原 13 项由 v532 引入 ⇒ v532 起线上 es 年报 10/11/12 月日期整体写成前一个月；还原严格 12 项 + `setiembre` 降级为解析别名）。输出链变更 ⇒ bump 作废历史键。（历史：v538 = E28 前端渲染层 reportType 门控；v534 = E25/P1④ 金块完整性 + 跨月同构治理；v533 = E25/P1③ 南半球季节反转锁；v532 = E25/P1①② es 真值锁射程补齐 + 全财年星历编年史与日期门禁；v531 = E25/P0 先天报告真值归位 + 双通道同源；v530 = E24⑥③(P1) 双通道口径收敛 + 小语种标签本地化；v529 = E24⑥③ 首版；v528 = E24④ 首版 es 同位语三式 + vi Năm 归一）

test('④ 缓存 key 统一且不低于已发布基线 v' + MIN_CACHE_VER + '(输出链变更必须 bump,防毒缓存复用)', () => {
  // 🔴 后继化 E162-刀六：财富年报财年卷键 ⇒ 二处 const→let；赋值点数/版本一致/基线判据不变
  // ⚠️ 只取 `const cacheKey = `wealth:vNNN:`` 赋值形式: 裸 match v\d+ 会命中注释里提及的历史键
  //   (如 wealth:v356:) → 误判"版本不一致"。
  const vers = [...serverSrc.matchAll(/(?:const|let)\s+cacheKey\s*=\s*`wealth:v(\d+):/g)].map((m) => m[1]);
  assert.ok(vers.length >= 3, 'wealth 缓存 key 赋值点数量异常: ' + vers.length);
  const uniq = [...new Set(vers)];
  assert.strictEqual(uniq.length, 1, '缓存 key 版本不一致: ' + uniq.join(', '));
  assert.ok(Number(uniq[0]) >= MIN_CACHE_VER,
    `缓存 key 版本 v${uniq[0]} 低于已发布基线 v${MIN_CACHE_VER} —— 输出链变更后忘了 bump(会复用毒缓存)`);
});

// ═══════════════ 注入缺陷自测(证明闸门会红) ═══════════════
test('【注入缺陷自测】把 stream:true 改成 false → 判据① 必须红', () => {
  const degraded = yearlyBranch().replace(/stream:\s*true/, 'stream: false');
  assert.strictEqual(isTrueStream(degraded), false, '闸门失效: 假流式未被识别');
});

test('【注入缺陷自测】注回旧全量二次推流 → 判据② 必须红', () => {
  const degraded = yearlyBranch() + "\nconst _chunks = _safeChunk(_full || '', 500);\nfor (const _c of _chunks) { res.write(_c); }";
  assert.strictEqual(hasSecondBatchEmit(degraded), true, '闸门失效: 二次推流未被识别');
});

test('【注入缺陷自测】把 Gemini 提到 DeepSeek 之前 → 判据③ 必须红', () => {
  const degraded = yearlyBranch().replace('完整度体检 #2(DeepSeek高温)', '完整度体检 #3(Gemini后备)');
  const [i1, i2, ig] = channelOrder(degraded);
  assert.ok(!(i1 > 0 && i2 > i1 && ig > i2), '闸门失效: 通道顺序违规未被识别');
});

test('【注入缺陷自测】把缓存 key 退回旧版本(低于基线) → 判据④ 必须红', () => {
  const degraded = serverSrc.replace(/(?:const|let)\s+cacheKey\s*=\s*`wealth:v\d+:/, 'let cacheKey = `wealth:v480:');
  const vers = [...degraded.matchAll(/(?:const|let)\s+cacheKey\s*=\s*`wealth:v(\d+):/g)].map((m) => m[1]);
  const uniq = [...new Set(vers)];
  assert.ok(uniq.length !== 1 || Number(uniq[0]) < MIN_CACHE_VER,
    '闸门失效: 低于基线的缓存版本未被识别');
});
