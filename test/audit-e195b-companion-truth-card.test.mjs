// ═══ E195-B 专项审计：灵宠付费权益真值封口（对齐 E195-A）× 界面机制与公开产品真值卡 × 日常闲聊零注入 × 七大禁区零改动 ═══
// 军令基线：main @ ca933c7（E195-A 提交）。纯本地断言：零网络、零模型调用、零 build。
//   ① 日常闲聊零注入锁  ② E195-A 新配额 / 否定边界 / 本人锚定实跑锁  ③ 界面三要素真值触发实跑锁
//   ④ 公开隐私边界与保密红线锁  ⑤ 七大禁区零改动守卫（提交区间版）＋ 入编两链、链段仍 134
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import * as E169 from '../web/src/lib/e169CompanionAnswer.mjs';
import * as UI from '../companion/e195UiAndPublicTruth.mjs';
import { e178SupportIntent } from '../companion/e178Compliance.mjs';
import { e1641ReadProfile, e1641ProfilePayload } from '../web/src/lib/e1641LivingProfile.mjs';
import { E162_QUOTA_MATRIX } from '../lib/commercial/e162Quota.mjs';
import { BOND_LEVEL_THRESHOLDS_V2, BOND_V2_TITLES, DAILY_CHECKIN_XP, DAILY_CHAT_CAP } from '../lib/soulBondV2.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const PKG = createRequire(import.meta.url)('../package.json');
const SELF = 'test/audit-e195b-companion-truth-card.test.mjs';
const BASE = 'ca933c7'; // 军令基线（E195-A 提交）
const END = 'HEAD'; // 🔴 后继化：E196+ 入编时钉到本役提交哈希（见 E188–E195-A 惯例）
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 区间为空（提交前）⇒ 量暂存区相对基线；区间内已有提交 ⇒ 恒按 BASE..END 核算，不再回落暂存区 */
const pick = (kind) => (...paths) => { const r = git('diff', kind, `${BASE}..${END}`, '--', ...paths); return r.trim() ? r : git('diff', '--cached', kind, BASE, '--', ...paths); };
const rg = pick('--numstat'); const names = pick('--name-only');
const numLines = (raw) => String(raw || '').trim().split('\n').filter(Boolean).reduce((a, l) => a + Number(l.split('\t')[0]) + Number(l.split('\t')[1]), 0);
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const UIPROBES = {
  zh: { bond: '默契等级', star: '灵犀星', phase: '晨曦星轨同频', origin: '为什么这么准' }, en: { bond: 'bond level', star: 'starlight', phase: 'Daylight Sync', origin: 'how does this work' },
  fr: { bond: 'lien astral', star: 'étoiles', phase: 'Harmonie Diurne', origin: 'principe' }, es: { bond: 'vínculo astral', star: 'estrellas', phase: 'Sincronía Diurna', origin: 'principio' },
  th: { bond: 'สายสัมพันธ์', star: 'ดารา', phase: 'พลังยามเช้า', origin: 'หลักการ' }, vi: { bond: 'tâm linh tương thông', star: 'tinh tú', phase: 'Đồng Điệu Ngày', origin: 'nguyên lý' },
};
const ROUTES = read('companion/routes.mjs');
const MODEL_TOKENS = ['Gem' + 'ini', 'Deep' + 'Seek', 'generative' + 'language', 'stream' + 'GenerateContent', 'GEMINI_' + 'API_KEY', 'Fall' + 'back'];

/** 镜像 routes E169 后缀块 IIFE 实跑（依赖以参数注入；与 audit-e169 ⑤b 同形制） */
const iifeStart = ROUTES.indexOf('+ (function () {\n        if (!_e169) return \'\';');
const iifeEnd = ROUTES.indexOf('})()', iifeStart) + 4;
const iifeSrc = ROUTES.slice(iifeStart + 2, iifeEnd);
const runIife = async (userText, o) => {
  const logs = [];
  const ctx = {
    _e169: E169, e195BuildUiTruthBlock: UI.e195BuildUiTruthBlock, _e162Sku: o.sku === undefined ? null : o.sku,
    _e164LastUserText: userText, lang: o.lang || 'zh', e178SupportIntent, _e165Bless: false,
    _e169It: E169.e169DetectIntents(userText, o.lang || 'zh'), _e169Deep: false, _e169EchoDays: 0,
    _e1641Profile: e1641ReadProfile({}), _e149EmotionSignal: null, _e123Mood: null,
    _e164: { lp: { e1641ProfilePayload: (p) => e1641ProfilePayload(p) } }, patchWealthPlans: async () => {},
    console: { log: (...a) => logs.push(a.join(' ')), warn: () => {} },
    truth: { natal: { moon: { sign: 'Cancer' } } }, buildE169DeepEmpathyBlock: () => '',
  };
  const out = await new Function(...Object.keys(ctx), `return ${iifeSrc};`)(...Object.values(ctx));
  return { out, logs };
};

/* ═══════════════ ① 日常闲聊零注入 ═══════════════ */
test('E195-B-① 日常闲聊零注入锁：普通闲聊 ⇒ E169 权益块不触发、E195-B 真值块返回空串；经 routes 后缀块链路实跑 0 字节', async () => {
  const chats = [
    ['今天工作好累', 'zh'], ['中午吃什么', 'zh'], ['I had a busy day', 'en'], ['我们明天去爬山吧', 'zh'],
    ['帮我看看这周的课程安排', 'zh'], ['I love this song so much', 'en'], ['On a mangé ensemble ce soir', 'fr'], ['Vamos al cine mañana', 'es'],
  ];
  for (const [q, l] of chats) {
    assert.equal(E169.e169DetectIntents(q, l).entitlement, false, `${l} 闲聊误命中权益意图：${q}`);
    assert.strictEqual(UI.e195BuildUiTruthBlock(q, l), '', `${l} 闲聊误命中界面真值：${q}`);
  }
  for (const [q, l] of [['中午吃什么', 'zh'], ['I had a busy day', 'en']]) {
    const { out, logs } = await runIife(q, { lang: l, sku: 'kindred_vip_annual' });
    assert.strictEqual(out, '', `${l} 闲聊经 routes 链路须零注入（实为 ${out.length} 字节）`);
    assert.equal(logs.some((x) => /E195-B|\[E169\] entitlement/.test(x)), false, `${l} 闲聊不得打印注入日志`);
  }
  assert.equal(UI.e195BuildUiTruthBlock('', 'zh'), '', '空文本 ⇒ 空串');
  assert.equal(UI.e195BuildUiTruthBlock(null, 'zh'), '', '非文本 ⇒ 空串');
});

/* ═══════════════ ② E195-A 新配额 · 否定边界 · 本人锚定 ═══════════════ */
test('E195-B-② E195-A 新配额 / 否定边界 / 本人锚定实跑锁：当前档位行、9/3/3 与 15/180/5/5/5、两套年报时间窗分离、单次不锁本人、硬纪律在座', async () => {
  const M = E162_QUOTA_MATRIX;
  const P = M.kindred_pass_monthly; const V = M.kindred_vip_annual;
  // 配额矩阵真源（E195-A @ ca933c7）与文案数字逐一对齐
  assert.deepEqual([P.deep_reports, P.deep_reports_daily, P.compat_monthly, P.annual_reports], [9, 3, 3, 0]);
  assert.deepEqual([V.deep_reports, V.deep_reports_yearly, V.deep_reports_daily, V.compat_monthly, V.annual_reports], [15, 180, 5, 5, 1]); // annual_reports＝财富年报 1/年；双人年报走独立账本 compat_annual_yearly
  assert.equal(V.compat_annual_yearly, 5, 'VIP 双人年报 5/年（独立账本键）');
  const zhVip = E169.e169BuildEntitlementBlock('zh', { currentTier: 'kindred_vip_annual' });
  const zhPass = E169.e169BuildEntitlementBlock('zh', { currentTier: 'kindred_pass_monthly' });
  const line = (blk, tag) => blk.split('\n').find((x) => x.startsWith(`- ${tag}：`)) || '';
  const passLine = line(zhPass, '全站月度通行证'); const vipLine = line(zhVip, 'VIP 年度全通');
  const T = E169.E195_TIER_TRUTH;
  // 主人当前档位
  assert.match(zhVip, /^- 主人当前档位：VIP 年度全通。/m);
  assert.match(zhPass, /^- 主人当前档位：全站月度通行证。/m);
  assert.match(E169.e169BuildEntitlementBlock('zh', { currentTier: 'free' }), /^- 主人当前档位：免费体验。/m);
  assert.equal(/^- 主人当前档位/m.test(E169.e169BuildEntitlementBlock('zh')), false, '未传档位 ⇒ 不编造当前档位');
  assert.equal(/^- 主人当前档位/m.test(E169.e169BuildEntitlementBlock('zh', { currentTier: 'bogus' })), false, '未知档位 ⇒ 不编造');
  // 月通 9/月・3/日 深报、3/月 双人月报、不含财富年报与双人年报
  assert.ok(passLine.includes(`每月 ${P.deep_reports} 份`) && passLine.includes(`每日上限 ${P.deep_reports_daily} 份`), '月通深报 9/月・3/日');
  assert.ok(passLine.includes(`双人月报每月 ${P.compat_monthly} 份`) && passLine.includes('独立额度，不占深报'), '月通双人月报 3/月 独立额度');
  assert.ok(passLine.includes('不含财富年度报告') && passLine.includes('也不含任何双人年度报告'), '月通须明确不含财富年报与双人年报');
  assert.ok(passLine.includes('须包含账号已锚定的本人星盘') && passLine.includes('财富月报（每月 1 份）'), '月通须含本人锚定口径与财富月报');
  assert.equal(/澳洲财年|按财年/.test(passLine), false, '月通不含任何年报 ⇒ 不得出现财年口径');
  // VIP 15/月・180/年・5/日 深报、5/月 月报、5 份/年 双人年报（含本人、三场景自由组合）
  assert.ok(vipLine.includes(`每月 ${V.deep_reports} 份`) && vipLine.includes(`每年 ${V.deep_reports_yearly} 份`) && vipLine.includes(`每日上限 ${V.deep_reports_daily} 份`), 'VIP 深报 15/月・180/年・5/日');
  assert.ok(vipLine.includes(`双人月报每月 ${V.compat_monthly} 份`), 'VIP 双人月报 5/月');
  assert.ok(vipLine.includes(`每自然年最多 ${V.compat_annual_yearly} 份`) && vipLine.includes('须包含账号已锚定的本人星盘') && vipLine.includes('三场景中自由组合') && vipLine.includes('按总份数计'), 'VIP 双人年报 5/年 须含本人、三场景自由组合、按总份数');
  assert.ok(vipLine.includes('重复回看已生成报告不扣次数'), 'VIP 年报须注明复读不扣次');
  // 两套年报时间窗清晰分离：双人年报＝次月 1 日起 12 个月；财富年报＝澳洲财年 7/1–6/30
  assert.ok(vipLine.includes('自首测次月 1 日起覆盖连续 12 个月') && vipLine.includes('期满前 30 天可续卷'), '双人年报时间窗');
  assert.ok(vipLine.includes('按澳洲财年 7 月 1 日至次年 6 月 30 日编排') && vipLine.includes('每年 5 月 1 日至 6 月 30 日可提前启封新财年卷') && vipLine.includes(`财富年度报告每自然年 ${V.annual_reports} 份`), '财富年报时间窗');
  // 「按财年整理」只能修饰财富年度报告：按「；」分句逐句核（硬纪律禁令句自身除外）
  const clauses = zhVip.split('\n').filter((x) => !x.startsWith('- 严禁')).flatMap((x) => x.split('；')).filter((x) => x.includes('按财年整理'));
  assert.ok(clauses.length >= 2 && clauses.every((x) => x.includes('财富年度报告') && !/双人年度报告|三场景年度报告/.test(x)), '严禁把「按财年整理」套到双人年度报告（逐句核）');
  assert.ok(vipLine.includes('含月度通行证全部基础权益') && vipLine.includes('灵魂成长年鉴立即解锁') && vipLine.includes('每年 6000 轮'), 'VIP 须含升级说明、年鉴即解锁与深聊年额');
  // 单次 / 三场景包不锁本人；免费档否定边界
  assert.ok(T.single_report.zh.includes('不锁账号本人') && T.single_report.zh.includes('不含双人月报与任何年度报告'));
  assert.ok(T.resonance_bundle_3.zh.includes('不锁账号本人') && T.resonance_bundle_3.zh.includes('不含财富报告'));
  assert.ok(T.free.zh.includes('不含深度报告') && T.free.zh.includes('每日塔罗'));
  assert.ok(E169.E195_ANCHOR_NOTE.zh.includes('support@kindredsouls.online') && E169.E195_ANCHOR_NOTE.zh.includes('不锁本人的单次解锁或三场景包'), '锚定更正说明与代测出口');
  // 硬纪律（禁止承诺无限制）
  const R = E169.E195_HARD_RULES.zh.join('\n');
  assert.ok(R.includes('禁止承诺无限制') && R.includes('严禁说月度通行证包含年度报告') && R.includes('风控阈值') && R.includes('单语纯净度'), '硬纪律四条在座');
  assert.equal(/\$\s?\d/.test(zhVip), false, '权益块零价格数字（E130 同源）');
  // 六语同构：每语种均含当前档位行、五个档位真值、锚定说明、≥5 条硬纪律；非中文不夹汉字
  for (const l of LANGS) {
    if (l === 'zh') continue;
    const b = E169.e169BuildEntitlementBlock(l, { currentTier: 'kindred_vip_annual' });
    assert.match(b, /^- [^\n]{0,60}VIP/m);
    assert.ok(b.includes('support@kindredsouls.online') && E169.E195_HARD_RULES[l].length >= 5, `${l} 锚定说明 / 硬纪律缺失`);
    // E195-B 新增内容（当前档位行 / 五档真值 / 锚定说明 / 硬纪律）不得夹汉字（E169 原有客服尾缀行不在本役范围）
    const fresh = [E169.E195_CURRENT_TIER_LINE[l]('X'), E169.E195_ANCHOR_NOTE[l], ...E169.E195_HARD_RULES[l], ...E169.E195_CURRENT_TIERS.map((t) => E169.E195_TIER_TRUTH[t][l])];
    assert.equal(fresh.some((r) => /[\u4e00-\u9fff]/.test(r)), false, `${l} E195-B 新增文案夹杂中文`);
  }
  // 经 routes 链路实跑：档位透传（VIP ⇒ 当前档位行）；未登录 / 无订阅 ⇒ 免费体验
  const vipRun = await runIife('我现在是年度 VIP 有哪些权限', { sku: 'kindred_vip_annual' });
  assert.match(vipRun.out, /^- 主人当前档位：VIP 年度全通。/m);
  assert.ok(/权益答疑档/.test(vipRun.out) && !/界面真值/.test(vipRun.out), '权益问法只出权益块');
  const freeRun = await runIife('月通含年报吗', { sku: null });
  assert.match(freeRun.out, /^- 主人当前档位：免费体验。/m);
  assert.match(freeRun.out, /也不含任何双人年度报告/);
  const onceRun = await runIife('单次付费可以帮朋友测吗', { sku: 'single_report' });
  assert.match(onceRun.out, /^- 主人当前档位：单场景深度报告。/m);
  assert.match(onceRun.out, /不锁账号本人/);
  assert.ok(ROUTES.includes("_e169.e169BuildEntitlementBlock(lang, { currentTier: (typeof _e162Sku === 'string' && _e162Sku) ? _e162Sku : 'free' })"), 'routes 须透传账号真实档位');
});

/* ═══════════════ ③ 界面三要素真值触发 ═══════════════ */
test('E195-B-③ 界面三要素真值触发实跑锁：9 级称号与阈值（对齐 soulBondV2 真源）、时段标签与默契无关、灵犀星暂无消耗或兑换', async () => {
  const bond = UI.e195BuildUiTruthBlock('初识星伴是什么意思', 'zh');
  assert.match(bond, /【界面真值·灵犀默契/);
  assert.ok(bond.includes('共 9 级') && bond.includes('满分 999'), '须告知 9 级 / 999');
  BOND_V2_TITLES.zh.forEach((t, i) => assert.ok(bond.includes(`${t}（${BOND_LEVEL_THRESHOLDS_V2[i]}）`), `缺第 ${i + 1} 级「${t}（${BOND_LEVEL_THRESHOLDS_V2[i]}）」`));
  assert.ok(bond.includes(`每日首次签到 +${DAILY_CHECKIN_XP}`) && bond.includes('每条 +1') && bond.includes('+2') && bond.includes(`每日对话累计上限 +${DAILY_CHAT_CAP}`), '成长方式须对齐真源');
  assert.ok(/每日首次签到 \+2；日常对话互动每条 \+1，长句或带情绪表达的表达 \+2，每日对话累计上限 \+6；/.test(bond), '签到 +2 / 对话 +1,+2 / 日上限 +6');
  const phase = UI.e195BuildUiTruthBlock('晨曦星轨同频是什么意思', 'zh');
  assert.match(phase, /【界面真值·顶栏时段氛围标签/);
  for (const w of ['05:00–11:59 晨曦星轨同频', '12:00–17:59 午后暖阳共振', '18:00–19:59 暮色微光同频', '20:00–04:59 星夜守护磁场']) assert.ok(phase.includes(w), `缺时段窗 ${w}`);
  assert.ok(phase.includes('与灵犀默契等级') && phase.includes('完全无关'), '须明示与默契等级无关');
  assert.equal(/灵犀默契共 9 级/.test(phase), false, '时段问法不得串入默契等级块');
  const star = UI.e195BuildUiTruthBlock('灵犀星能换什么', 'zh');
  assert.match(star, /【界面真值·灵犀星/);
  assert.ok(star.includes('每日首次点击灵宠打卡 +1') && star.includes('当天只计 1 次'), '灵犀星 +1 规则');
  assert.ok(star.includes('暂不涉及任何消耗或兑换用途'), '灵犀星暂无消耗或兑换用途');
  assert.equal(/商城|奖品|抵扣/.test(star.replace('严禁编造积分商城、兑换奖品或抵扣功能', '')), false, '严禁编造商城 / 奖品 / 抵扣（禁令句本身除外）');
  // 六语同构：每语种四主题均可触发，且不夹汉字（zh 除外）/ zh 不夹拉丁词（E195-B 标识、邮箱、Milo/Sophia 除外）
  const probes = { zh: ['默契等级', '灵犀星', '晨曦星轨同频', '为什么这么准'], en: ['bond level', 'starlight', 'Daylight Sync', 'how does this work'], fr: ['lien astral', 'étoiles', 'Harmonie Diurne', 'principe'], es: ['vínculo astral', 'estrellas', 'Sincronía Diurna', 'principio'], th: ['สายสัมพันธ์', 'ดารา', 'พลังยามเช้า', 'หลักการ'], vi: ['tâm linh tương thông', 'tinh tú', 'Đồng Điệu Ngày', 'nguyên lý'] };
  for (const l of LANGS) for (const q of probes[l]) {
    const b = UI.e195BuildUiTruthBlock(q, l);
    assert.ok(b.length > 150 && /E195-B/.test(b), `${l} 「${q}」未触发真值块`);
    if (l !== 'zh') assert.equal(/[\u4e00-\u9fff]/.test(b), false, `${l} 真值块夹杂中文`);
    else assert.equal(/[A-Za-z]{2,}/.test(b.replace(/E195-B/g, '').replace(/support@kindredsouls\.online/g, '').replace(/Milo|Sophia/g, '')), false, 'zh 真值块夹杂英文词');
  }
  // 经 routes 链路实跑：命中 ⇒ 注入并留结构化日志；权益问法不带界面块
  const r1 = await runIife('晨曦星轨同频是什么意思', { sku: 'kindred_pass_monthly' });
  assert.match(r1.out, /【界面真值·顶栏时段氛围标签/);
  assert.ok(r1.logs.some((x) => /\[E195-B\] ui\/public truth block lang=zh/.test(x)), '须留结构化日志');
  assert.equal(/权益答疑档/.test(r1.out), false, '界面问法不得串入权益块');
  assert.ok(ROUTES.includes("if (typeof e195BuildUiTruthBlock === 'function') { const _e195Ui = e195BuildUiTruthBlock(_e164LastUserText, lang); if (_e195Ui) {"), 'routes 须按关键词命中才注入');
});

/* ═══════════════ ④ 公开隐私边界与保密红线 ═══════════════ */
test('E195-B-④ 公开隐私边界与保密红线锁：含推演原理 / 隐私文化定位与 support@ 邮箱；六语全部真值块不含底层模型名、冷却秒数或风控参数', () => {
  const zh = UI.e195BuildUiTruthBlock('这个为什么这么准，我的出生信息安全吗', 'zh');
  assert.match(zh, /【产品真值·推演原理与隐私边界/);
  for (const k of ['八字', '易经卦象', '星历', '真太阳时', '出生城市经纬度', '仅用于推演计算', '文化探索与自我觉察', 'support@kindredsouls.online', '管理订阅']) assert.ok(zh.includes(k), `缺公开口径：${k}`);
  const en = UI.e195BuildUiTruthBlock('how does this work', 'en');
  assert.ok(en.includes('support@kindredsouls.online') && /Manage subscription/.test(en) && /true solar time/.test(en));
  // 保密红线：六语 × 四主题全部真值块 ＋ 六语权益块，均不得出现底层模型名 / 备选架构 / 冷却秒数 / 风控阈值
  const all = [];
  for (const l of LANGS) {
    for (const t of UI.E195B_TOPICS) all.push(UI.e195BuildUiTruthBlock(UIPROBES[l][t], l));
    // 权益块：硬纪律行本身含「严禁暴露冷却秒数 / 阈值」的禁令措辞 ⇒ 检查时剔除禁令行，只量真值正文
    const ent = E169.e169BuildEntitlementBlock(l, { currentTier: 'kindred_vip_annual' });
    all.push(ent.split('\n').filter((x) => !E169.E195_HARD_RULES[l].some((r) => x === `- ${r}`)).join('\n'));
  }
  for (const b of all) {
    assert.ok(b.length > 0);
    assert.equal(MODEL_TOKENS.some((t) => b.includes(t)), false, `真值块泄露底层模型 / 架构名：${b.slice(0, 40)}`);
    assert.equal(/\b\d+\s*(?:秒|seconds?\b)/.test(b), false, '不得出现冷却秒数');
    assert.equal(/冷却|cooldown|(?:阈值|threshold)\s*[:：=]?\s*\d/i.test(b), false, '不得出现防刷冷却或风控阈值');
  }
  assert.equal(MODEL_TOKENS.some((t) => read(SELF).includes(t)), false, '专项审计严禁任何真实模型调用');
  assert.ok(!read(SELF).includes('fetch(' + 'https://'), '专项审计严禁发起网络请求');
  assert.ok(!['npm run ' + 'build', 'vite ' + 'build'].some((t) => read(SELF).includes(t)), '专项审计严禁前端 build');
});

/* ═══════════════ ⑤ 七大禁区零改动（提交区间版） ═══════════════ */
test('E195-B-⑤ 七大禁区零改动守卫：personaVoice / e178Compliance / server.js / api / billing / lib/commercial / db 在 BASE..END（提交前按暂存区）0 字节；E178 售后分流与拼装镜像锚点在座；入编两链、链段仍 134', () => {
  const FORBIDDEN = ['companion/personaVoice.mjs', 'companion/e178Compliance.mjs', 'server.js', 'api/', 'billing/', 'lib/commercial/', 'db/'];
  for (const p of FORBIDDEN) {
    assert.equal(numLines(rg(p)), 0, `${p} 须 0 字节改动（BASE ${BASE}..${END}）`);
    assert.equal(names(p).trim(), '', `${p} 不得新增 / 删除 / 改名文件`);
  }
  // E178 售后分流优先级与 e169 消费侧条件兜底逐字保活
  assert.ok(ROUTES.includes('!e178SupportIntent(_e164LastUserText, lang)'), '售后轮须继续跳过权益块');
  assert.ok(ROUTES.includes('[E178] passive support turn'), '售后轮结构化日志须在座');
  assert.ok(ROUTES.includes("import { e195BuildUiTruthBlock } from './e195UiAndPublicTruth.mjs';"), 'E195-B 顶层 import 须在 @companion-body 标记之外');
  const begin = ROUTES.indexOf('// @companion-body-begin');
  assert.ok(ROUTES.indexOf("import { e195BuildUiTruthBlock }") < begin, 'import 不得落在拼合体内（镜像零漂移）');
  assert.equal(read('companion/personaVoice.mjs').includes('[E195'), false, '不得塞进常驻总纲');
  // 入编两链（e195a 之后、同一链段末尾；不新开链段）
  for (const k of ['test:fast', 'test:astro']) {
    const s = PKG.scripts[k];
    const iA = s.indexOf('test/audit-e195a-quota-and-natal-anchor.test.mjs');
    const i = s.indexOf(SELF);
    assert.ok(iA > 0 && i > iA, `${k} 中 e195b 须居 e195a 之后`);
    assert.equal((s.match(new RegExp(SELF.replace(/[.]/g, '\\.'), 'g')) || []).length, 1, `${k} 中 e195b 须恰一次`);
  }
  assert.strictEqual(PKG.scripts['test:astro'].split('&&').map((x) => x.trim()).filter(Boolean).length, 134, '军规链段数漂移');
});
