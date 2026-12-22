/**
 * 🐂 E171.7（主公军令 2026-12-22）定向单测：过期日会话键自动清扫 × 写满配额自愈重试 × 流式落盘节流守卫
 *   全 Mock、零网络、零 DOM 渲染（纯核行为 ＋ 源码接线断言 ＋ 后端零改动防线）。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const DS = await import('../web/src/lib/dailyChatSession.mjs');
const {
  loadDailyChatSession, saveDailyChatSession, chatSessionKey, pruneExpiredDailyChatSessions,
  pruneExpiredDailyChatSessionsOnce, e1717CreateChatPersistGate,
} = DS;

/** localStorage Mock（Map 底座；可注入「首次 setItem 抛指定错误」） */
function mockStorage(seed = {}, opts = {}) {
  const m = new Map(Object.entries(seed));
  let fails = opts.failFirst ?? 0;
  const st = {
    m, setCalls: 0,
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => {
      st.setCalls += 1;
      if (fails > 0) { fails -= 1; throw opts.err || Object.assign(new Error('The quota has been exceeded.'), { name: 'QuotaExceededError' }); }
      m.set(k, String(v));
    },
    removeItem: (k) => { m.delete(k); },
  };
  return st;
}
const TODAY = '2026-12-22';
const quotaErr = () => Object.assign(new Error('The quota has been exceeded.'), { name: 'QuotaExceededError' });
const sess = (sig, date) => JSON.stringify({ chartSig: sig, dateStr: date, expireAt: Date.now() + 1e9, messages: [{ id: 'm1', sender: 'user', text: 'hi', timestamp: 1 }] });
const KEEPS = ['sb-xxx-auth-token', 'ks_soul_bond_state', 'ks_starlight_count', 'ks_familiar_lastchat_day', 'ks_familiar', 'ks_active_mood',
  'ks_familiar_profile_abc_2026-12-01', 'ks_chat_session_anon', 'soul_chronicle_state'];

test('E171.7-1 过期清扫：仅删严格早于今日的 ks_chat_session_* 键，今日键与其他业务键 100% 保留', () => {
  const s = mockStorage({
    [chatSessionKey('sigA', '2026-12-21')]: sess('sigA', '2026-12-21'),   // 1 天前
    [chatSessionKey('sigB', '2026-11-22')]: sess('sigB', '2026-11-22'),   // 30 天前（不同 chartSig）
    [chatSessionKey('sigC', '2025-01-01')]: sess('sigC', '2025-01-01'),   // 去年
    [chatSessionKey('sigA', TODAY)]: sess('sigA', TODAY),                 // 今日键
    ...Object.fromEntries(KEEPS.map((k) => [k, 'v'])),
  });
  const n = pruneExpiredDailyChatSessions(TODAY, s);
  assert.equal(n, 3, '恰删 3 个过期日会话键');
  assert.equal(s.m.has(chatSessionKey('sigA', TODAY)), true, '今日键保留');
  for (const k of KEEPS) assert.equal(s.m.has(k), true, `业务键 ${k} 不动`);
  assert.equal(s.m.size, KEEPS.length + 1);
  // 同页同日只扫描一次（第二次直接 0，不再遍历）
  const s2 = mockStorage({ [chatSessionKey('sigA', '2026-12-01')]: 'x' });
  assert.equal(pruneExpiredDailyChatSessionsOnce(TODAY, s2), 1);
  s2.m.set(chatSessionKey('sigB', '2026-12-01'), 'y');
  assert.equal(pruneExpiredDailyChatSessionsOnce(TODAY, s2), 0, '同日二次调用不重复扫描');
  // 开舱读取顺手清扫（双保险之一）
  const s3 = mockStorage({ [chatSessionKey('old', '2026-12-20')]: 'x', [chatSessionKey('sigA', TODAY)]: sess('sigA', TODAY) });
  const got = loadDailyChatSession(s3, 'sigA', TODAY);
  assert.equal(got && got.messages.length, 1);
  assert.equal(s3.m.has(chatSessionKey('old', '2026-12-20')), false, 'loadDailyChatSession 触发过期键清扫');
  // 异常环境绝不抛错
  assert.equal(pruneExpiredDailyChatSessions(TODAY, null), 0);
  assert.equal(pruneExpiredDailyChatSessions('2026-12', mockStorage()), 0, '非法今日键 ⇒ 0');
  assert.equal(pruneExpiredDailyChatSessions(TODAY, { get length() { throw new Error('denied'); } }), 0, '受限存储 ⇒ 0 不抛');
});

test('E171.7-2 配额自愈：首次写满 ⇒ 自动清扫过期键后二次写入成功；无键可清/非配额错 ⇒ 静默 false 不崩溃', () => {
  const s = mockStorage({ [chatSessionKey('old', '2026-12-01')]: 'x'.repeat(50) }, { failFirst: 1 });
  const ok = saveDailyChatSession(s, 'sigA', TODAY, [{ id: 'u1', role: 'user', text: '你好' }], 'plain', []);
  assert.equal(ok, true, '清扫后重试写入成功');
  assert.equal(s.m.has(chatSessionKey('old', '2026-12-01')), false, '过期键已被清扫');
  assert.equal(s.m.has(chatSessionKey('sigA', TODAY)), true, '今日会话档在场');
  assert.equal(s.setCalls, 3, '首次写会话键失败 → 清扫 → 重试会话键 1 次 + 跨日标记 1 次');
  // 无过期键可清 ⇒ 不重试，静默 false
  const s2 = mockStorage({}, { failFirst: 5 });
  assert.equal(saveDailyChatSession(s2, 'sigA', TODAY, [{ id: 'u1', role: 'user', text: 'a' }]), false);
  assert.equal(s2.setCalls, 1, '无键可清 ⇒ 不做无谓重试');
  // 非配额类错误（如无痕模式 SecurityError）⇒ 直接 false，不触发清扫重试
  const s3 = mockStorage({ [chatSessionKey('old', '2026-12-01')]: 'x' }, { failFirst: 5, err: Object.assign(new Error('denied'), { name: 'SecurityError' }) });
  assert.equal(saveDailyChatSession(s3, 'sigA', TODAY, [{ id: 'u1', role: 'user', text: 'a' }]), false);
  assert.equal(s3.m.has(chatSessionKey('old', '2026-12-01')), true, '非配额错误不清扫');
  // Firefox 名称 / Chromium code 22 同样判定为配额错
  const s4 = mockStorage({ [chatSessionKey('old', '2026-12-01')]: 'x' }, { failFirst: 1, err: Object.assign(new Error('x'), { name: 'NS_ERROR_DOM_QUOTA_REACHED' }) });
  assert.equal(saveDailyChatSession(s4, 'sigA', TODAY, [{ id: 'u1', role: 'user', text: 'a' }]), true);
  assert.equal(DS.isQuotaExceededError(Object.assign(new Error('x'), { code: 22 })), true);
  assert.equal(DS.isQuotaExceededError(new Error('plain')), false);
});

test('E171.7-3 流式节流守卫：流式中零同步写盘，结束/卸载/切后台兜底路径接线完整，后端零改动', () => {
  // 纯核行为：90ms tick × 50 次 ⇒ 写盘 0 次
  const calls = [];
  let state = { open: true, msgs: [{ id: 'a1', role: 'assistant', text: '流' }], tail: '' };
  const gate = e1717CreateChatPersistGate(
    (withBuffer) => (state.open ? { text: state.msgs[0].text + (withBuffer ? state.tail : ''), withBuffer } : null),
    (pack) => { calls.push(pack); return true; },
  );
  for (let i = 0; i < 50; i++) assert.equal(gate.note({ streaming: true }), 'deferred');
  assert.equal(calls.length, 0, '流式进行中 50 次 tick ⇒ 零写盘');
  assert.deepEqual(gate.stats, { saves: 0, deferred: 50 });
  assert.equal(gate.dirty, true);
  // 切后台 / 卸载兜底：flush 恰写 1 次且带上缓冲尾字
  state.tail = '式尾字';
  assert.equal(gate.flush(), 'saved');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].text, '流式尾字', '兜底写盘合并 90ms 缓冲区尾字（零丢字）');
  assert.equal(calls[0].withBuffer, true);
  assert.equal(gate.flush(), 'clean', '无未落盘缓冲 ⇒ 不重复写盘');
  // 流式结束（streaming 翻回 false 的消息变更）⇒ 即时落盘 1 次
  assert.equal(gate.note({ streaming: false }), 'saved');
  assert.equal(calls.length, 2);
  assert.equal(calls[1].withBuffer, false);
  state.open = false;
  assert.equal(gate.note({ streaming: true }), 'deferred');
  assert.equal(gate.flush(), 'skipped', '关舱后无可写档 ⇒ 跳过');
  // 源码接线断言
  const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
  const noteAt = SHEET.indexOf('e1717GateRef.current.note({ streaming })');
  assert.ok(noteAt > 0, '消息变更经落盘闸 note（流式中置脏不写盘）');
  assert.ok(SHEET.indexOf('e1717FlushRef.current()') < SHEET.indexOf("bufRef.current = '';\n    if (throttleRef.current)"), '关舱先兜底落盘、后清缓冲');
  assert.match(SHEET, /addEventListener\('pagehide', onHide\)/, 'pagehide 兜底已接线');
  assert.match(SHEET, /addEventListener\('visibilitychange', onVis\)/, '切后台兜底已接线');
  assert.match(SHEET, /visibilityState === 'hidden'/, '仅切至后台时兜底写盘');
  assert.match(SHEET, /removeEventListener\('pagehide', onHide\)[\s\S]{0,200}onHide\(\);/, '卸载清理时兜底落盘 1 次');
  assert.ok(/setStreaming\(true\);[\s\S]{0,700}saveDailyChatSession\(/.test(SHEET), '用户发送新消息时先落盘 1 次');
  assert.equal(/THROTTLE_MS = 90/.test(SHEET), true, '90ms 节流常量不动（只改写盘时机）');
  // 两链入编 ＋ 后端零改动防线
  const pkg = JSON.parse(read('package.json'));
  for (const k of ['test:fast', 'test:astro']) {
    assert.ok(pkg.scripts[k].includes('test/audit-e1717-local-chat-storage.test.mjs'), `${k} 已入编 E171.7`);
    assert.ok(pkg.scripts[k].includes('test/audit-e171-prompt-slimming.test.mjs'), `${k} 仍含 E171 预算闸`);
  }
  // 🔴 后继化（E171.9 入编 2026-12-22）：原断言按「工作区未提交改动」判后端零改动，仅在该军令当次会话成立；
  //    改为对 E171.7 上产提交（040d431）本身做永久核验——该提交只许动前端两核心文件＋测试链＋dist 产物。
  const e1717Files = execFileSync('git', ['diff', '--name-only', '040d431^', '040d431'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter(Boolean);
  assert.ok(e1717Files.length > 0, 'E171.7 提交可追溯');
  const backend = e1717Files.filter((f) => /^(companion|billing|lib\/commercial)\//.test(f) || f.endsWith('personaVoice.mjs'));
  assert.deepEqual(backend, [], 'E171.7 上产提交后端目录与 personaVoice.mjs 零改动');
  let envTxt = '';
  try { envTxt = read('.env'); } catch { /* 仓内无 .env ⇒ 视为默认 sandbox */ }
  assert.equal(/PAYMENT_MODE=(?!sandbox)/.test(envTxt), false, 'PAYMENT_MODE 仍为 sandbox');
});
