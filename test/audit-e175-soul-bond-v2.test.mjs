// 🐂 E175（主公军令 2026-12-26）：灵犀默契 2.0 一期地基专项守卫
// 锁定：① 90 天精确数值（第 6/14/30/44/60/71/83/90 天落 Lv.2–Lv.9，第 90 天 999，第 91 天 bond 锁 999 而 star_points +10）
//      ② 防刷与护盾（单日封顶 / 漏签自动消耗 / 断签不扣历史分 / 已领里程碑不重发 / 调表日期拒绝）
//      ③ 旧 87/100 幂等无感迁移 87/999 + 87 星辉积分
//      ④ 六语纯度与零价格词、契约小卡五项、顶栏零膨胀、server.js 最小改动与 Webhook 顺序
//      ⑤ Supabase 幂等 DDL / RLS 只读、链段 134 与断点隔离
// 说明：只读源码 + 纯函数单测，零网络、零模型调用；全量 test:astro 的历史存量红不在本役范围。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  BOND_V2_VERSION, BOND_XP_MAX, BOND_LEVEL_THRESHOLDS_V2, STREAK_MILESTONES,
  BOND_V2_TITLES, BOND_V2_PREFIX, BOND_V2_CARD, BOND_V2_LANGS,
  applyEvent, sanitizeV2State, emptyV2State, migrateLegacyV1, snapshot,
  bondV2StatusLabel, cardText, levelOf, dailyCapFor, streakBonusFor,
  validateLocalDate, fullAttendanceMath, createSoulBondV2Store,
} from '../lib/soulBondV2.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const PKG = createRequire(import.meta.url)('../package.json');
const SERVER = read('server.js');
const CSS = read('web/src/App.css');
const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
const CARD_TSX = read('web/src/components/SoulBondCard.tsx');
const SQL = read('supabase/migrations/20261226_soul_bond_v2.sql');
const SELF = 'test/audit-e175-soul-bond-v2.test.mjs';
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const count = (s, sub) => s.split(sub).length - 1;

/** 模拟第 startDay..endDay 每天满勤（3 条长句消息 = 当日对话 6 分封顶） */
function runFullAttendance(state, startDay, endDay, ctx) {
  let st = state;
  const days = [];
  for (let d = startDay; d <= endDay; d++) {
    const now = new Date(Date.UTC(2026, 0, 1));
    now.setUTCDate(now.getUTCDate() + d - 1);
    const localDate = now.toISOString().slice(0, 10);
    for (let m = 0; m < 3; m++) {
      const out = applyEvent(st, { kind: 'chat', textLength: 30, hasEmotion: false, localDate },
        { ...ctx, utcNow: now });
      assert.equal(out.error, null, `第 ${d} 天入账不得报错`);
      st = out.state;
    }
    days.push({ d, bond_xp: st.bond_xp, star_points: st.star_points, level: st.level, streak_days: st.streak_days });
  }
  return { state: st, days };
}

/* ═══════════ 一、90 天精确数值单测 ═══════════ */
test('E175-① 满勤 90 天硬校验：6×8 + 23×9 + 61×10 + 134 = 999，9 级阈值严格锁死', () => {
  assert.deepEqual(BOND_LEVEL_THRESHOLDS_V2, [0, 48, 140, 290, 450, 610, 760, 880, 999]);
  const f = fullAttendanceMath();
  assert.equal(f.baseDays, 865);
  assert.equal(f.milestoneXp, 134);
  assert.equal(f.total, 999);
  assert.equal(f.expected, BOND_XP_MAX);
  assert.deepEqual(STREAK_MILESTONES.map((m) => [...m]), [[7, 10], [14, 15], [30, 25], [60, 35], [90, 49]]);
  assert.equal(dailyCapFor(1), 8);
  assert.equal(dailyCapFor(7), 9);
  assert.equal(dailyCapFor(30), 10);
  assert.equal(streakBonusFor(6), 0);
  assert.equal(streakBonusFor(7), 1);
  assert.equal(streakBonusFor(30), 2);
});

test('E175-② 第 1→90 天每日满勤：第 6/14/30/44/60/71/83/90 天精准落入 Lv.2–Lv.9，第 90 天严格 999', () => {
  const ctx = { isSubscriber: false };
  const { state, days } = runFullAttendance(emptyV2State(), 1, 90, ctx);
  const marks = { 6: 2, 14: 3, 30: 4, 44: 5, 60: 6, 71: 7, 83: 8, 90: 9 };
  for (const [d, lv] of Object.entries(marks)) {
    const row = days[Number(d) - 1];
    assert.equal(row.level, lv, `第 ${d} 天须落 Lv.${lv}，实得 Lv.${row.level}（bond=${row.bond_xp}）`);
  }
  assert.equal(days[89].bond_xp, 999, '第 90 天结束须严格等于 999');
  assert.equal(days[89].star_points, 999, '1:1 同步入账：积分轨第 90 天亦为 999');
  assert.equal(state.level, 9);
  assert.equal(state.streak_days, 90);
  assert.deepEqual(state.claimed_milestones, [7, 14, 30, 60, 90]);
  assert.equal(levelOf(47), 1); assert.equal(levelOf(48), 2); assert.equal(levelOf(139), 2);
  assert.equal(levelOf(140), 3); assert.equal(levelOf(998), 8); assert.equal(levelOf(999), 9);
});

test('E175-③ 第 91 天继续满勤：bond_xp 锁 999，star_points 继续 +10，里程碑绝不重发', () => {
  const ctx = { isSubscriber: false };
  const a = runFullAttendance(emptyV2State(), 1, 90, ctx);
  const before = a.state.star_points;
  const b = runFullAttendance(a.state, 91, 91, ctx);
  assert.equal(b.state.bond_xp, 999, '默契轨严格 Math.min(999, next)');
  assert.equal(b.state.star_points - before, 10, '积分轨无上限，第 91 天继续 +10');
  assert.equal(b.state.level, 9);
  assert.deepEqual(b.state.claimed_milestones, [7, 14, 30, 60, 90]);
});

/* ═══════════ 二、防刷与护盾单测 ═══════════ */
test('E175-④ 单日 50 条长消息不超过当日上限（签到 2 + 对话 6 + 连签加成 0 = 8）', () => {
  const now = new Date(Date.UTC(2026, 5, 10));
  const localDate = '2026-06-10';
  let st = emptyV2State();
  for (let i = 0; i < 50; i++) {
    const out = applyEvent(st, { kind: 'chat', textLength: 120, hasEmotion: true, localDate }, { isSubscriber: false, utcNow: now });
    assert.equal(out.error, null);
    st = out.state;
  }
  assert.equal(st.bond_xp, 8, '当日满勤上限 8 分，50 条消息不得刷过');
  assert.equal(st.star_points, 8);
  assert.equal(st.daily_chat_xp, 6);
  assert.equal(st.daily_checkin_done, true);
  assert.equal(snapshot(st, {}).daily_remaining, 0);
});

test('E175-⑤ 漏 1 天有护盾自动扣 1 张保连签；无护盾连签归 1 但 bond_xp/level/star_points 丝毫不降', () => {
  const ctx = { isSubscriber: false };
  const start = new Date(Date.UTC(2026, 5, 1));
  let st = emptyV2State();
  // 连续 5 天满勤
  for (let d = 0; d < 5; d++) {
    const now = new Date(start.getTime() + d * 86400000);
    const out = applyEvent(st, { kind: 'chat', textLength: 30, hasEmotion: false, localDate: now.toISOString().slice(0, 10) }, { ...ctx, utcNow: now });
    st = out.state;
  }
  assert.equal(st.streak_days, 5);
  const frozen = { bond_xp: st.bond_xp, level: st.level, star_points: st.star_points };
  // 相隔 2 天（漏 1 天）：免费每月 1 张护盾 ⇒ 自动消耗 1 张、连签 +1
  const gapNow = new Date(start.getTime() + 6 * 86400000);
  const withShield = applyEvent(st, { kind: 'chat', textLength: 30, hasEmotion: false, localDate: gapNow.toISOString().slice(0, 10) }, { ...ctx, utcNow: gapNow });
  assert.equal(withShield.delta.shieldTriggered, true, '护盾须自动启用');
  assert.equal(withShield.delta.shieldUsed, 1, '漏 1 天须恰好消耗 1 张');
  assert.equal(withShield.state.streak_days, 6, '连签须保住并 +1');
  assert.equal(withShield.state.shields_used, 1);
  assert.equal(withShield.state.shield_month, '2026-06');
  // 同月再漏 2 天：护盾已用尽 ⇒ 连签归 1，历史分毫不扣
  const gap2 = new Date(start.getTime() + 9 * 86400000);
  const noShield = applyEvent(withShield.state, { kind: 'chat', textLength: 30, hasEmotion: false, localDate: gap2.toISOString().slice(0, 10) }, { ...ctx, utcNow: gap2 });
  assert.equal(noShield.delta.shieldTriggered, false);
  assert.equal(noShield.delta.streakReset, true);
  assert.equal(noShield.state.streak_days, 1);
  assert.equal(noShield.state.bond_xp >= frozen.bond_xp, true, 'bond_xp 永不扣减');
  assert.equal(noShield.state.level >= frozen.level, true, 'level 永不回退');
  assert.equal(noShield.state.star_points >= frozen.star_points, true, 'star_points 永不扣减');
  // 会员每月 3 张
  assert.equal(snapshot(emptyV2State(), { isSubscriber: true }).shield_quota, 3);
  assert.equal(snapshot(emptyV2State(), { isSubscriber: false }).shield_quota, 1);
});

test('E175-⑥ 已领里程碑断签重爬绝不二次发放；超范围调表日期被拒绝；仪式 +15 仅入积分轨', () => {
  const ctx = { isSubscriber: false };
  // 到第 7 天领 +10 里程碑
  const a = runFullAttendance(emptyV2State(), 1, 7, ctx);
  assert.deepEqual(a.state.claimed_milestones, [7]);
  const beforeXp = a.state.bond_xp, beforeStar = a.state.star_points;
  // 大幅断签（漏 10 天，护盾不足）⇒ streak 归 1
  const jump = new Date(Date.UTC(2026, 0, 1) + 20 * 86400000);
  let st = applyEvent(a.state, { kind: 'chat', textLength: 30, hasEmotion: false, localDate: jump.toISOString().slice(0, 10) }, { ...ctx, utcNow: jump }).state;
  assert.equal(st.streak_days, 1);
  // 连续再爬 8 天 ⇒ 再次达到 7 天连签，但 7 天里程碑已领 ⇒ 不二次发放
  const b = runFullAttendance(st, 21, 28, ctx);
  assert.equal(b.state.streak_days >= 7, true);
  assert.deepEqual(b.state.claimed_milestones, [7], '已领里程碑绝不二次发放');
  // 超范围调表：相对 UTC 当日 ±2 天以上 ⇒ 拒绝
  const now = new Date(Date.UTC(2026, 5, 10));
  assert.equal(validateLocalDate('2026-06-10', now).ok, true);
  assert.equal(validateLocalDate('2026-06-11', now).ok, true);
  assert.equal(validateLocalDate('2026-06-09', now).ok, true);
  assert.equal(validateLocalDate('2026-06-12', now).ok, false);
  assert.equal(validateLocalDate('2026-06-08', now).ok, false);
  assert.equal(validateLocalDate('not-a-date', now).ok, false);
  const bad = applyEvent(emptyV2State(), { kind: 'chat', localDate: '2026-06-20' }, { utcNow: now });
  assert.equal(bad.error, 'out_of_range');
  assert.equal(bad.state.bond_xp, 0, '调表刷分被拒绝时零入账');
  // 仪式回礼 +15 仅 star_points
  const ritual = applyEvent(emptyV2State(), { kind: 'ritual', localDate: '2026-06-10' }, { utcNow: now });
  assert.equal(ritual.error, null);
  assert.equal(ritual.state.bond_xp, 0, '仪式回礼不破坏 999 默契主轨');
  assert.equal(ritual.state.star_points, 15);
  assert.equal(ritual.delta.ritualPoints, 15);
  assert.ok(beforeXp > 0 && beforeStar > 0);
});

test('E175-⑦ 缺表优雅降级：DB 表不存在时读/写捕获错误并返回降级标记，绝不抛 500', async () => {
  const logs = [];
  const store = createSoulBondV2Store({
    safeFetch: async () => ({ ok: false, status: 404, json: async () => ({ message: 'relation "soul_bond_ledgers" does not exist', code: '42P01' }) }),
    config: () => ({ url: 'https://example.supabase.co', key: 'stub', anon: 'stub' }),
    log: (m) => logs.push(m),
  });
  assert.equal(await store.read('u1'), null, '缺表读取须安全返回 null');
  const w = await store.upsert('u1', emptyV2State());
  assert.equal(w.degraded, true);
  assert.ok(logs.some((m) => m.includes('尚未建表')), '须打清晰中文提示');
  assert.equal(store.LEDGER_TABLE, 'soul_bond_ledgers');
});

/* ═══════════ 三、旧数据兼容单测 ═══════════ */
test('E175-⑧ 旧 87/100 迁移无损变 87/999 + star_points 87，且幂等不重复叠加', () => {
  const legacy = { resonanceScore: 87, bondLevel: 'lv3', updatedAt: 1766500000000 };
  const m = migrateLegacyV1(legacy, '2026-12-26');
  assert.equal(m.v, 2);
  assert.equal(m.bond_xp, 87);
  assert.equal(m.star_points, 87);
  assert.equal(m.level, 2);
  assert.equal(m.legacy_migrated, true);
  // 再迁移一次：legacy_migrated 已真 ⇒ 空档起步，绝不重复叠加
  const again = migrateLegacyV1(m, '2026-12-26');
  assert.equal(again.bond_xp, 0, '已迁移档再合并须从空档起步（后端幂等单向）');
  assert.equal(bondV2StatusLabel('zh', m), '灵犀默契 Lv.2 微光渐近 · 87/999');
  assert.ok(!bondV2StatusLabel('zh', m).includes('/100'), '顶栏不得残留旧 100 分制');
  // 坏档 fail-closed
  const bad = sanitizeV2State({ bond_xp: 'oops', star_points: -100, level: 99, claimed_milestones: [7, 7, 999] });
  assert.equal(bad.bond_xp, 0);
  assert.equal(bad.star_points, 0);
  assert.deepEqual(bad.claimed_milestones, [7]);
});

/* ═══════════ 四、六语纯度与零价格词静态守卫 ═══════════ */
const CJK = /[\u4e00-\u9fff]/;
const THAI = /[\u0e00-\u0e7f]/;
const LATIN = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/;
const PRICE_WORDS = /¥|\$|€|£|\b(?:USD|EUR|GBP|CNY)\b|\d+(?:\.\d+)?\s*(?:元|美元|欧元|英镑)|购买|付费|支付|充值|订阅|会员价|价格|开通|折扣|优惠|立即下单|checkout|subscribe|price|purchase|pay\s*now|buy\s*now|upgrade\s*now/i;

test('E175-⑨ 9 级称号与契约小卡 6 语文案：100% 单语纯净、零跨语种泄漏、零价格/交易导购词', () => {
  assert.equal(BOND_V2_LANGS.length, 6);
  for (const l of BOND_V2_LANGS) {
    const titles = BOND_V2_TITLES[l];
    assert.equal(titles.length, 9, `${l} 须恰 9 级称号`);
    for (const t of titles) {
      assert.ok(t.length > 0);
      if (l === 'zh') { assert.ok(CJK.test(t), `zh 称号须中文：${t}`); assert.ok(!THAI.test(t) && !LATIN.test(t), `zh 称号不得夹杂外语：${t}`); }
      else if (l === 'th') { assert.ok(THAI.test(t), `th 称号须泰文：${t}`); assert.ok(!CJK.test(t) && !LATIN.test(t), `th 称号不得夹杂外语：${t}`); }
      else { assert.ok(LATIN.test(t), `${l} 称号须本语拉丁字母：${t}`); assert.ok(!CJK.test(t) && !THAI.test(t), `${l} 称号不得夹杂中文/泰文：${t}`); }
      assert.ok(!PRICE_WORDS.test(t), `${l} 称号不得含价格/交易词：${t}`);
    }
    const c = BOND_V2_CARD[l];
    assert.equal(Object.keys(c).length, 17, `${l} 小卡文案须 17 条`);
    for (const [k, v] of Object.entries(c)) {
      assert.ok(!PRICE_WORDS.test(v), `${l}.${k} 不得含价格/交易词：${v}`);
      // 插值占位符 {{days}}/{{xp}} 与版本记号 2.0 为纯数值模板，非外语泄漏
      const vc = v.replace(/\{\{\w+\}\}/g, '').replace(/2\.0/g, '');
      if (l === 'zh') { assert.ok(CJK.test(vc), `zh.${k} 须中文`); assert.ok(!THAI.test(vc) && !LATIN.test(vc), `zh.${k} 不得夹杂外语：${v}`); }
      else if (l === 'th') { assert.ok(THAI.test(vc), `th.${k} 须泰文`); assert.ok(!CJK.test(vc) && !LATIN.test(vc), `th.${k} 不得夹杂外语`); }
      else { assert.ok(LATIN.test(vc), `${l}.${k} 须本语拉丁字母`); assert.ok(!CJK.test(vc) && !THAI.test(vc), `${l}.${k} 不得夹杂中文/泰文`); }
    }
    assert.ok(BOND_V2_PREFIX[l] && BOND_V2_PREFIX[l].length > 0);
    assert.ok(cardText(l, 'milestoneReward', { days: 7, xp: 10 }).includes('7'));
    assert.ok(bondV2StatusLabel(l, emptyV2State()).includes('/999'));
  }
  // 前端 i18n 6 语 locales 与后端共享常量逐字同源
  for (const l of BOND_V2_LANGS) {
    const j = JSON.parse(read(`web/src/i18n/locales/${l}.json`));
    assert.ok(j.familiar && j.familiar.bondV2, `${l} locale 须录入 familiar.bondV2`);
    for (let i = 0; i < 9; i++) assert.equal(j.familiar.bondV2.titles[`lv${i + 1}`], BOND_V2_TITLES[l][i], `${l} Lv.${i + 1} 称号须与后端常量逐字一致`);
    for (const [k, v] of Object.entries(BOND_V2_CARD[l])) assert.equal(j.familiar.bondV2.card[k], v, `${l}.card.${k} 须与后端常量逐字一致`);
  }
  // 小卡组件与顶栏源码零硬编码价格/交易词（渲染文本真源为 BOND_V2_CARD + txt() 键寻址）
  const renderSrc = bare(CARD_TSX).replace(/\/\/.*$/gm, '');
  const jsxStrings = [...renderSrc.matchAll(/>([^<>{}]+)</g)].map((m) => m[1]).join(' ');
  assert.ok(!PRICE_WORDS.test(jsxStrings), '小卡 JSX 固定文本不得含价格/交易词');
  assert.ok(renderSrc.includes('data-testid="soul-bond-card"'));
  for (const id of ['bond-card-level', 'bond-card-streak', 'bond-card-today', 'bond-card-shield', 'bond-card-points']) {
    assert.ok(renderSrc.includes(`data-testid="${id}"`), `小卡须含 ${id} 区块`);
  }
  assert.ok(renderSrc.includes("e.key === 'Escape'"), '小卡须支持 Esc 关闭');
  assert.ok(renderSrc.includes("'pointerdown'"), '小卡须支持点击外部关闭');
  assert.ok(SHEET.includes('data-testid="soul-bond-status-trigger"'), '状态行须升级为可点击触发器');
  assert.ok(SHEET.includes('bondV2StatusLabel(lang, bondState)'), '顶栏须由 v2 引擎驱动');
});

/* ═══════════ 五、server.js 最小改动 / 中间件顺序 / 断点隔离 ═══════════ */
test('E175-⑩ server.js 极薄挂载：三接口位于 auth 中间件之后、前端兜底之前，Webhook 顺序零改动', () => {
  const src = SERVER;
  assert.ok(src.includes("from './lib/soulBondV2.js'"), 'server.js 须仅 import 独立引擎');
  for (const r of ["app.get('/api/soul-bond', soulBondV2.getHandler)", "app.post('/api/soul-bond/event', soulBondV2.eventHandler)", "app.post('/api/soul-bond/merge-legacy', soulBondV2.mergeLegacyHandler)"]) {
    assert.ok(src.includes(r), `缺极薄路由：${r}`);
  }
  const iWebhook = src.indexOf("app.post('/api/webhook', express.raw({ type: 'application/json' }), billing.webhookHandler)");
  const iMe = src.indexOf("app.get('/api/me', billing.meHandler)");
  const iBond = src.indexOf("app.get('/api/soul-bond', soulBondV2.getHandler)");
  const iFallback = src.indexOf('app.get(/.*/, (req, res, next) => {');
  assert.ok(iWebhook > 0 && iMe > 0 && iBond > 0 && iFallback > 0);
  assert.ok(iWebhook < iMe && iMe < iBond && iBond < iFallback, 'Webhook → /api/me → E175 三接口 → SPA 兜底顺序严格保持');
  assert.equal(count(src, 'express.raw({ type: '), 1, 'Webhook express.raw() 零改动（全站恰 1 处）');
  assert.ok(!/soul.?bond/i.test(src.slice(iWebhook, iMe)), 'Webhook 与 /api/me 之间不得插入 E175 逻辑');
  // 极薄：server.js 内 E175 相关代码行数受限（import + 装配 + 3 挂载 + 注释）
  const e175Lines = SERVER.split('\n').filter((l) => /soulBondV2|E175|soul-bond/i.test(l)).length;
  assert.ok(e175Lines <= 20, `server.js E175 改动须极薄（实得 ${e175Lines} 行）`);
  assert.ok(!SERVER.includes('billing.webhookHandler = '), '计费链路零改动');
  assert.ok(!SERVER.includes('PAYMENT_MODE=live'), 'PAYMENT_MODE=sandbox 铁律');
});

test('E175-⑪ Supabase 幂等 DDL 与 RLS 只读；E175 CSS 块置于 E172.7 断点之前，链段仍 134', () => {
  assert.ok(SQL.includes('CREATE TABLE IF NOT EXISTS soul_bond_ledgers'));
  for (const col of ['bond_xp', 'star_points', 'level', 'streak_days', 'longest_streak', 'last_active_date', 'daily_date',
    'daily_checkin_done', 'daily_chat_xp', 'daily_streak_bonus_done', 'claimed_milestones', 'shield_month',
    'shields_used', 'legacy_migrated', 'updated_at']) assert.ok(SQL.includes(col), `DDL 缺字段 ${col}`);
  const SQL_CODE = SQL.replace(/--.*$/gm, '');
  assert.ok(SQL_CODE.includes('ENABLE ROW LEVEL SECURITY'));
  assert.ok(/CREATE POLICY[\s\S]*FOR SELECT TO authenticated/.test(SQL_CODE), 'RLS 仅授予本人只读');
  assert.ok(!/FOR (ALL|INSERT|UPDATE|DELETE)/.test(SQL_CODE), 'RLS 严禁授予写入策略');
  assert.ok(SQL.includes('service_key'), '写入须收拢至后端 service_key');
  // CSS 断点隔离：E175 块在 E172.7 之二断点之前，且不含任何媒体查询分叉
  const iE175 = CSS.indexOf('🏆 E175（主公军令 2026-12-26）：灵犀契约小卡');
  const iE1727 = CSS.indexOf('🔮 E172.7（主公军令 2026-12-24）之二');
  assert.ok(iE175 > 0 && iE1727 > iE175, 'E175 样式块须置于 E172.7 之二断点之前');
  const e175Block = CSS.slice(iE175, iE1727);
  assert.ok(!/@media/.test(e175Block), 'E175 CSS 块不得引入媒体查询分叉');
  assert.ok(e175Block.includes('.ks-bond-card {') && e175Block.includes('position: absolute'));
  assert.ok(e175Block.includes('z-index: 12'), '小卡层级高于聊天流、低于登录/付费弹窗');
  assert.ok(!/padding-bottom:\s*6px|margin-top:\s*-4px|top:\s*-8px/.test(e175Block), 'E175 不得触犯 E173.x 特征声明');
  // 链段与接入
  const fast = PKG.scripts['test:fast'], astro = PKG.scripts['test:astro'];
  assert.equal(count(fast, SELF), 1, 'test:fast 须接入且仅接入一次');
  assert.equal(count(astro, SELF), 1, 'test:astro 须接入且仅接入一次');
  assert.equal(count(astro, '&&') + 1, 134, '链段数仍 134');
  assert.ok(astro.includes('test/audit-e174-familiar-idle-fx-audio.test.mjs ' + SELF), 'E175 审计须并入末段不新开链段');
  assert.ok(BOND_V2_VERSION === 2 && BOND_XP_MAX === 999);
});
