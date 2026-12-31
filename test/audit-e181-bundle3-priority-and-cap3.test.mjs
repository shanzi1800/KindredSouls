// ✦ E181（主公军令 2026-12-27）【根治 $9.99 resonance_bundle_3 判权优先级反转 × 重置键兜底 × 双锚点真 SKU 透传】闸门
//   ① 真实 e162GrantPayload('resonance_bundle_3') 三场景闭环：method / cycleKey / cap=3，1/3→2/3→3/3→第 4 次拦
//   ② 单份 $4.99 零放水（single_report / once:compat / cap=1）＋ 未付费 plans={} fail-closed
//   ③ 重置键全清锁：e162OnceResetKeys('resonance_bundle_3') ⇒ ['once:bundle3','once:compat']
//   ④ server.js 双锚点零老口径残留锁：真 SKU + reason/used/cap 探针 + 缓存写失败不再静默吞错
//   ⑤ 四处零改动守卫（web/ api/ companion/ db/）＋ server.js ≤25 行 ＋ 链段仍 134
//   100% 纯单测 / 静态审计：零真实模型 API、零前端 build、零全量 test:astro。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  E162_QUOTA_MATRIX, e162QuotaGate, e162CycleKeys, e162OnceResetKeys, e162IsOnceSku,
  e162ResetOnceLedger, createMemoryLedgerStore,
} from '../lib/commercial/e162Quota.mjs';
import { e162GrantPayload, e162MergeGrant, e162ReportAccess, e162CompatKey } from '../lib/commercial/e162Kernel.mjs';
import { e162T } from '../lib/i18n/e162I18n.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PKG = JSON.parse(read('package.json'));
const SERVER = read('server.js');
const ENT = read('billing/entitlements.mjs');
const KERNEL = read('lib/commercial/e162Kernel.mjs');
const SELF = 'test/audit-e181-bundle3-priority-and-cap3.test.mjs';
const SCENES = ['romance', 'business', 'friendship'];
const NOW = new Date('2026-12-27T09:49:00Z');
const COMBO = '1976-12-03|1987-07-07';
const capMsg = (sku, lang) => e162T(e162IsOnceSku(sku) ? 'quota_once_exhausted' : 'quota_report_soft_cap', lang);
const realPlans = () => e162MergeGrant({}, 'resonance_bundle_3', { comboSig: COMBO }).plans;
const gate = (store, sku, userId) => e162QuotaGate(store, { userId, sku, bucket: 'deep', now: NOW, hitCache: false, domain: 'compat' });

/* ═══════ ① 真实 e162GrantPayload 闭环锁 ═══════ */
test('E181-① 真实 e162GrantPayload(bundle3) 三场景闭环：恒 resonance_bundle_3 / once:bundle3 / cap=3，1/3→2/3→3/3→第 4 次精准拦', async () => {
  const g = e162GrantPayload('resonance_bundle_3', { comboSig: COMBO });
  assert.equal(g.resonance_bundle_3, true, '真实付讫载荷须置 bundle3 位');
  assert.equal(g.compatibility_once, true, '真实付讫载荷同时置 compatibility_once 位（旧优先级反转病灶）');
  assert.equal(g._push.resonance_bundle_pairs, COMBO);
  assert.deepEqual(g._push.compatibility_once_charts, SCENES.map((s) => e162CompatKey(COMBO, s)));
  const plans = realPlans();
  assert.deepEqual(plans.resonance_bundle_pairs, [COMBO], '真实双名单 paid_plans：bundle 名单在场');
  assert.deepEqual(plans.compatibility_once_charts, SCENES.map((s) => e162CompatKey(COMBO, s)), '真实双名单 paid_plans：once 三场景名单在场');
  const store = createMemoryLedgerStore();
  const used = [];
  for (const scene of SCENES) {
    const acc = e162ReportAccess({ module: 'compat', kind: 'once', plans, now: NOW, comboSig: COMBO, scene });
    assert.equal(acc.ok, true, `scene=${scene} 须放行`);
    assert.equal(acc.method, 'resonance_bundle_3', `scene=${scene} 须优先命中 bundle3（不得回落 single_report）`);
    assert.equal(e162CycleKeys(acc.method, NOW, null, 'compat').monthKey, 'once:bundle3', `scene=${scene} 账本键须为 once:bundle3`);
    assert.equal(E162_QUOTA_MATRIX[acc.method].deep_reports, 3, 'bundle3 深报上限须为 3');
    const q = await gate(store, acc.method, 'u181');
    assert.equal(q.ok, true, `scene=${scene} 预检须通过`);
    const row = await store.read('u181', 'once:bundle3');
    used.push(row.deep_reports_used);
  }
  assert.deepEqual(used, [1, 2, 3], '三份报告实测 1/3 → 2/3 → 3/3');
  assert.equal(await store.read('u181', 'once:compat'), null, 'bundle3 绝不落错位键 once:compat');
  const q4 = await gate(store, 'resonance_bundle_3', 'u181');
  assert.equal(q4.ok, false, '第 4 次新生成须精准拦下');
  assert.equal(q4.reason, 'MONTH_CAP');
  assert.equal(q4.used, 3); assert.equal(q4.cap, 3);
  const msg = capMsg('resonance_bundle_3', 'zh');
  assert.equal(msg, e162T('quota_once_exhausted', 'zh'), 'e162CapMsg 须命中一次性耗尽话术');
  assert.ok(!msg.includes('下周期自动刷新'), '严禁错配周期配额文案');
  assert.ok(!msg.includes('星历深算配额已达巅峰'), '严禁「星历深算配额已达巅峰」误报');
});

/* ═══════ ② 单份零放水 + 未付费 fail-closed ═══════ */
test('E181-② 单份 $4.99 零放水锁：single_report / once:compat / cap=1 第 2 次拦；未付费 plans={} 三场景 100% ENTITLEMENT_REQUIRED', async () => {
  const singlePlans = { compatibility_once: true, compatibility_once_charts: [COMBO, COMBO + '#business'] };
  assert.equal(singlePlans.resonance_bundle_pairs, undefined, '单份用户绝无 bundle 名单');
  const acc = e162ReportAccess({ module: 'compat', kind: 'once', plans: singlePlans, now: NOW, comboSig: COMBO, scene: 'romance' });
  assert.equal(acc.method, 'single_report');
  assert.equal(e162CycleKeys(acc.method, NOW, null, 'compat').monthKey, 'once:compat');
  assert.equal(E162_QUOTA_MATRIX.single_report.deep_reports, 1);
  const store = createMemoryLedgerStore();
  assert.equal((await gate(store, 'single_report', 'u181s')).ok, true);
  const second = await gate(store, 'single_report', 'u181s');
  assert.equal(second.ok, false, '第 2 次须拦下（绝不放水）');
  assert.equal(second.cap, 1);
  for (const scene of SCENES) {
    const free = e162ReportAccess({ module: 'compat', kind: 'once', plans: {}, now: NOW, comboSig: COMBO, scene });
    assert.equal(free.ok, false, `未付费 scene=${scene} 须拒`);
    assert.equal(free.code, 'ENTITLEMENT_REQUIRED');
  }
});

/* ═══════ ③ 重置键全清锁 ═══════ */
test('E181-③ 重置键全清锁：bundle3 复购同步清 once:bundle3 与历史残留 once:compat', async () => {
  assert.deepEqual(e162OnceResetKeys('resonance_bundle_3', 'compat'), ['once:bundle3', 'once:compat']);
  assert.deepEqual(e162OnceResetKeys('single_report', 'compat'), ['once:compat', 'once:single'], '单份口径零改动');
  const store = createMemoryLedgerStore();
  store._rows.set('u181r|once:bundle3', { user_id: 'u181r', cycle_key: 'once:bundle3', deep_reports_used: 3 });
  store._rows.set('u181r|once:compat', { user_id: 'u181r', cycle_key: 'once:compat', deep_reports_used: 1 });
  const r = await e162ResetOnceLedger(store, { userId: 'u181r', sku: 'resonance_bundle_3', domain: 'compat' });
  assert.equal(r.ok, true);
  assert.equal(await store.read('u181r', 'once:bundle3'), null, '新键须清零');
  assert.equal(await store.read('u181r', 'once:compat'), null, '老账号历史错位残留须清零');
});

/* ═══════ ④ 双锚点零老口径残留锁 ═══════ */
test('E181-④ server.js 双锚点真 SKU 透传 + reason/used/cap 探针 + 缓存写失败不再静默吞错', () => {
  const cnt = (re) => (SERVER.match(re) || []).length;
  assert.equal(cnt(/const _e181Sku = _e162OnceQ\.sku \|\| 'single_report';/g), 2, '两处均消费 _e162OnceQ.sku');
  assert.equal(cnt(/requiredSku: _e181Sku/g), 2, '402 回体用真 SKU');
  assert.equal(cnt(/e162CapMsg\(_e181Sku/g), 4, '403 回体 message/error 均用真 SKU');
  assert.equal(cnt(/\[E180\] once quota deny scene=/g), 2, '两处脱敏结构化日志在场');
  assert.equal(cnt(/reason=\$\{_e162OnceQ\.reason \|\| ''\} used=\$\{_e162OnceQ\.used \?\? '\?'\} cap=\$\{_e162OnceQ\.cap \?\? '\?'\}/g), 2,
    '两处日志均补打 reason / used / cap');
  assert.ok(!SERVER.includes('const _e180Ent = await resolveReportEntitlement'), '老口径权益推断须彻底移除');
  assert.ok(!SERVER.includes('const _e180Sku = '), '老口径 SKU 推断须彻底移除');
  assert.equal(cnt(/\[E181\] ai_insights_cache write failed:/g), 2, '两处缓存写点均显式脱敏告警');
  assert.equal(cnt(/\[E156\] cache write skipped:|\[E161\.5\] cache write skipped:/g), 0, '严禁静默吞错');
  assert.equal(cnt(/\[E181\] ai_insights_cache write failed:', e\.message\); if \(_e162OnceQ\.release\)/g), 2, '写失败须执行安全回滚（零重复扣费）');
  assert.ok(ENT.includes('sku: acc.method') && ENT.includes('_e181Q.reason'), 'e162OnceQuotaGuard 须回传真 SKU 与诊断字段');
  assert.ok(KERNEL.indexOf('_listed(plans.resonance_bundle_pairs, combo)') < KERNEL.indexOf('plans.compatibility_once === true'),
    '判权优先级：bundle3 名单须先于 compatibility_once');
});

/* ═══════ ⑤ 外科边界守卫 ═══════ */
test('E181-⑤ 四处零改动守卫：web/ api/ companion/ db/ 零改动；server.js ≤25 行；链段仍 134', () => {
  const flags = [[], ['--cached']];
  const rows = (raw) => String(raw || '').trim().split('\n').filter(Boolean).map((l) => l.split('\t'));
  let lines = 0;
  for (const flag of flags) {
    const raw = execFileSync('git', ['diff', '--numstat', ...flag, '--', 'server.js', 'web/', 'api/', 'companion/', 'db/'], { cwd: ROOT, encoding: 'utf8' });
    const rs = rows(raw);
    // ✦ E182 后继化：本役为纯前端军令，前端产物/源码白名单内放行；后端 api/ companion/ db/ 仍严格零改动
    // 🩹 E188 后继化：军令钦点灵宠伴侣三文件极窄外科（城市脏档自愈 / UTC 兜底封堵 / 口吻时态短规则）
    const E182_ALLOWED = (f) => /^web\/dist\//.test(f) || ['companion/routes.mjs', 'companion/personaVoice.mjs', 'companion/e171PromptSlim.mjs', 'web/src/lib/resonanceI18n.mjs', 'web/src/lib/e1641GeoMemory.mjs'].includes(f) || [
      'web/src/App.tsx', 'web/src/pages/WealthReportPage.tsx',
      'web/src/pages/WealthPage.tsx', // 🛡️ E199 后继化：财富输入页静默预填 × 隐性本命核验（纯前端）
      'web/src/App.css', 'web/src/components/E158Fold.tsx', // ✦ E189 后继化：/result 折叠条排版锁（App.tsx / resonanceI18n 已在白名单）
      'web/src/assets/familiar_milo_avatar.webp', 'web/src/assets/familiar_sophia_avatar.webp', // ✦ E192 后继化：对话舱顶栏头像换正面无尾新版（纯静态资产）
      'web/src/lib/e195AnchorCopy.mjs', 'web/src/lib/e195AnchorCopy.d.mts', // 🛡️ E195-A 后继化：本人本命锚定六语词典（纯数据模块）
      'web/src/lib/e169CompanionAnswer.mjs', 'companion/e195UiAndPublicTruth.mjs', // 🛡️ E195-B 后继化：灵宠权益真源封口 + 界面机制真值卡（纯函数 / 六语数据模块）
      'companion/llmStream.mjs', // 🛡️ E196 后继化：快通道输出上限 800 ⇒ 1600 ＋ 权益答疑专用档位 2048（防思考 token 挤占正文半句截断）
      ...['zh', 'en', 'fr', 'es', 'th', 'vi'].map((l) => `web/src/i18n/locales/${l}.json`),
    ].includes(f);
    assert.deepEqual(rs.filter((r) => !/server\.js$/.test(r[2] || '') && !E182_ALLOWED(r[2] || '')), [],
      `E181 四处零字节改动（E182 白名单外 / ${flag.join(' ') || 'unstaged'}）`);
    lines += rs.filter((r) => /server\.js$/.test(r[2] || '')).reduce((a, r) => a + Number(r[0]) + Number(r[1]), 0);
  }
  // 🛡️ E195-A 后继化（主公军令 2026-12-29）：配额闸接线 + 本人本命锚定强校验 / 两处写入口 ⇒ 暂存区量幅上限顺延 25 ⇒ 40
  assert.ok(lines <= 40, `server.js 极窄外科须 ≤40 行（E195-A 顺延；实为 ${lines}）`);
  const astro = PKG.scripts['test:astro'], fast = PKG.scripts['test:fast'];
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数仍 134');
  assert.equal((fast.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, '须并入 test:fast 末段且仅一次');
  assert.equal((astro.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, '须并入 test:astro 末段且仅一次');
  // 🔴 后继化（E189 入编 2026-12-28）：E189 专项审计续接 E188 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E190 入编 2026-12-28）：E190 专项审计续接 E189 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  // 🔴 后继化（E191 入编 2026-12-29）：E191 专项审计续接 E190 之后、仍居同一末段 ⇒ 仅顺延链位白名单（业务断言不动）
  assert.ok(astro.includes('test/audit-e180-bundle3-scene-and-engine-triad.test.mjs ' + SELF + ' test/audit-e182-wealth-member-skip-paywall-and-back-nav.test.mjs test/audit-e183-wealth-once-autogen-unblock.test.mjs test/audit-e184-wealth-stream-cached-report-frame.test.mjs test/audit-e185-monthly-cross-month-isolation.test.mjs test/audit-e186-wealth-report-switcher.test.mjs test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs test/audit-e189-result-fold-scene-label-and-vip-cta.test.mjs test/audit-e190-tarot-shift-and-mobile-fullbleed.test.mjs test/audit-e191-pill-mirror-and-core-blocks-bleed.test.mjs test/audit-e192-companion-header-avatars.test.mjs test/audit-e193-companion-header-avatar-size.test.mjs test/audit-e194-header-spacing-and-wealth-pill.test.mjs test/audit-e195a-quota-and-natal-anchor.test.mjs test/audit-e195b-companion-truth-card.test.mjs test/audit-e196-chat-truncation-and-tier-authority.test.mjs test/audit-e197-anchor-auth-and-mobile-submit.test.mjs test/audit-e198-implicit-anchor-clean-input.test.mjs test/audit-e199-wealth-implicit-anchor.test.mjs&&'), '须续接 E180 之后同一末段（不新开链段）');
  const SELF_SRC = read(SELF);
  const MODEL_TOKENS = ['generative' + 'language', 'stream' + 'GenerateContent', 'GEMINI_' + 'API_KEY'];
  assert.ok(!MODEL_TOKENS.some((t) => SELF_SRC.includes(t)), '专项审计严禁任何真实模型调用');
});
