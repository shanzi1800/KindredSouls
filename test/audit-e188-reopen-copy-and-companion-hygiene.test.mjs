// ═══ E188 专项审计：全站「展开阅读」六语更名 × 「款慢」脏城市封口与自愈 × UTC 深夜兜底清零 × 口吻/时态/本命短规则 × 六大禁区零改动 ═══
// 军令基线：main @ db2c99e（E187 提交）。纯本地断言：零网络、零模型调用、零 DDL。
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const SELF = 'test/audit-e188-reopen-copy-and-companion-hygiene.test.mjs';
const BASE = 'db2c99e'; // 军令基线（E187 提交）
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];

const DICT = await import('../web/src/lib/resonanceI18n.mjs');
const GEO = await import('../web/src/lib/e1641GeoMemory.mjs');
const SLIM = await import('../companion/e171PromptSlim.mjs');
const { E177_FIREWALL_MARKERS } = await import('../companion/e177Firewall.mjs');

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
/** 区间为空（提交前）⇒ 量暂存区相对基线；提交后恒按 BASE..HEAD 核算 */
const rg = (...paths) => { const r = git('diff', '--numstat', `${BASE}..HEAD`, '--', ...paths); return r.trim() ? r : git('diff', '--cached', '--numstat', BASE, '--', ...paths); };
const names = (...paths) => { const r = git('diff', '--name-only', `${BASE}..HEAD`, '--', ...paths); return r.trim() ? r : git('diff', '--cached', '--name-only', BASE, '--', ...paths); };

/* ── ① 六语「展开阅读」锁 ─────────────────────────────────────────────── */
test('E188-① 六语「展开阅读」锁：report_unlocked_reopen 六语词条与 splitReopenLabel 拆分均已更新；web/src 运行时字符串零「展开重温」残留', () => {
  assert.deepEqual(DICT.resT('zh', 'report_unlocked_reopen'), '已解锁 · 点击展开阅读');
  const EXPECT = {
    zh: ['已解锁', '展开阅读 ▼'], en: ['Unlocked', 'Expand to read ▼'], fr: ['Débloqué', 'Déplier et lire ▼'],
    es: ['Desbloqueado', 'Desplegar y leer ▼'], th: ['ปลดล็อกแล้ว', 'เปิดอ่าน ▼'], vi: ['Đã mở khóa', 'Mở để đọc ▼'],
  };
  for (const l of LANGS) {
    const parts = DICT.splitReopenLabel(l);
    assert.deepEqual(parts, EXPECT[l], `${l} 折叠条拆分`);
    assert.ok(!/点击|Tap to/.test(parts[1]), `${l} 右侧胶囊不得残留「点击 / Tap to」`);
  }
  // 全站运行时字符串零残留（注释不计）：剥块注释与整行 // 注释后逐文件检索
  const OLD = ['展开重温', 'Tap to Reopen', 'Rouvrir', 'Reabrir', 'แตะเพื่ออ่านอีกครั้ง', 'Chạm để xem lại'];
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  for (const f of walk(path.join(ROOT, 'web/src'))) {
    if (!/\.(tsx?|mjs|js|css)$/.test(f)) continue;
    const src = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const o of OLD) assert.ok(!src.includes(o), `${path.relative(ROOT, f)} 运行时字符串残留旧文案「${o}」`);
  }
  // 消费侧零改动：折叠条仍走字典单值拆两截（reopenLabel 自带 ▼）
  const TAROT = read('web/src/components/TarotDailyCard.tsx');
  assert.ok(TAROT.includes('<span className="ks-e158-bar-reopen">{accordion.reopenLabel}</span>') && !TAROT.includes('{accordion.reopenLabel} ▼'), '塔罗折叠条 reopenLabel 结构零改动');
});

/* ── ② 「款慢」拦截＋自愈清洗实跑锁 ───────────────────────────────────── */
test('E188-② 「款慢」拦截＋自愈清洗实跑锁：返程/回复类反例不写 home；真实城市精确捕获；历史脏值读取与注入均被清洗过滤', () => {
  const NEG = ['客户回款慢，现金流紧张', '回款慢了，压力大', '这单回款慢得离谱', '回款周期太长', '回复你一下', '汇报进度', '回答我', '回头再说', '回想一下'];
  for (const t of NEG) { const r = GEO.e1641ClassifyStatement(t, 'zh'); assert.ok(!r || !r.home, `反例「${t}」不得写 home（实为 ${JSON.stringify(r)}）`); }
  const POS = [['回到深圳了', '深圳'], ['回上海出差', '上海'], ['返回墨尔本', '墨尔本'], ['回老家杭州', '杭州'], ['我已经回到上海了', '上海']];
  for (const [t, exp] of POS) { const r = GEO.e1641ClassifyStatement(t, 'zh'); assert.equal(r && r.home, exp, `正例「${t}」须精确捕获 ${exp}`); assert.equal(r.back, true, `正例「${t}」仍判返程`); }
  // 读档自愈：历史脏值「款慢」⇒ 读出为空；真实城市原样
  const dirty = { companion_geo: { home_city: '款慢', home_updated_at: 1 }, companion_city: '款慢' };
  assert.equal(GEO.e1641ReadGeo(dirty).home_city, '', '脏常驻城读档须为空');
  assert.equal(GEO.e1641ReadGeo({ companion_city: '款慢' }).home_city, '', '旧版 companion_city 脏值读档须为空');
  assert.equal(GEO.e1641ReadGeo({ companion_geo: { home_city: '深圳' } }).home_city, '深圳', '真实城市读档不受影响');
  assert.equal(GEO.isValidGeoCity('款慢'), false); assert.equal(GEO.isValidGeoCity('款慢得离谱'), false); assert.equal(GEO.isValidGeoCity('款周期太长'), false);
  assert.equal(GEO.isValidGeoCity('深圳'), true); assert.equal(GEO.isValidGeoCity('Melbourne'), true);
  assert.equal(GEO.e188HomeDropped(dirty), true, '脏档须触发自愈信号'); assert.equal(GEO.e188HomeDropped({ companion_geo: { home_city: '深圳' } }), false);
  assert.deepEqual(GEO.e188GeoHealPayload(dirty), { companion_geo: {}, companion_city: '' }, '自愈回写载荷须清空脏常驻城');
  // 注入自愈：脏城市 ⇒ 「当前城市未知」，绝不拼入 Prompt；真实城市照常
  const rt = (city) => ({ dateISO: '2026-12-28', hm: '11:45', weekday: 1, dayPart: 'morning', elapsed: [], city, hour: 11 });
  assert.ok(!SLIM.e171BuildSpaceLock('zh', { rt: rt('款慢'), anchor: '', seasonLabel: '冬' }).includes('款慢'), '时空锁不得注入「款慢」');
  assert.ok(SLIM.e171BuildSpaceLock('zh', { rt: rt('款慢'), anchor: '', seasonLabel: '冬' }).includes('当前城市未知'));
  assert.ok(SLIM.e171BuildSpaceLock('zh', { rt: rt('深圳'), anchor: '', seasonLabel: '冬' }).includes('当前城市：深圳'));
  // 服务端接线：读档自愈回写 + 终端 currentCity 合法性闸
  const ROUTES = read('companion/routes.mjs');
  assert.ok(ROUTES.includes("typeof _e164.g1.e188HomeDropped === 'function' && _e164.g1.e188HomeDropped(auth.plans) === true") && ROUTES.includes('patchWealthPlans(_e188Uid, _e164.g1.e188GeoHealPayload(auth.plans))'), '常驻城脏档读侧自愈回写接线');
  assert.ok(ROUTES.includes("!_e164.g1.isValidGeoCity(_e163Rt.city)) _e163Rt.city = '';"), 'currentCity 注入前过地名合法性闸');
});

/* ── ③ UTC 深夜兜底清零锁 ─────────────────────────────────────────────── */
test('E188-③ UTC 深夜兜底清零锁：E145/E146 不再以 getUTCHours() 伪造时段（客户端小时优先，缺失 ⇒ null 跳过）；personaVoice 零写死「今晚的月亮」', () => {
  const ROUTES = read('companion/routes.mjs');
  assert.equal(/getUTCHours\(\)/.test(ROUTES), false, 'companion/routes.mjs 不得再读服务器 UTC 钟点');
  for (const v of ['_e145Hour', '_e146Hour']) {
    assert.ok(ROUTES.includes(`Number.isFinite(Number(_e163Rt.hour))) ? Number(_e163Rt.hour)`), `${v} 须优先取客户端本地小时`);
    assert.ok(ROUTES.includes(`if (${v} === null) return '';`), `${v} 缺失须跳过时段分档注入`);
  }
  const PV = read('companion/personaVoice.mjs');
  assert.equal(PV.includes('今晚的月亮'), false, '月相仪式范例不得写死「今晚」');
  assert.ok(PV.includes('「此刻的月亮…」'), '月相仪式范例改为「此刻的月亮」');
});

/* ── ④ 口吻/时态/本命规则与 E178 无伤锁 ───────────────────────────────── */
test('E188-④ 口吻/时态/本命规则与 E178 无伤锁：三条短规则在位且六语齐备；防火墙标记不入总纲；e178Compliance.mjs 零字节改动', () => {
  const SRC = read('companion/e171PromptSlim.mjs');
  for (const k of ['E188_TENSE', 'E188_NATAL']) {
    assert.ok(SRC.includes(`const ${k} = {`), `${k} 规则表在位`);
    const m = SRC.match(new RegExp(`const ${k} = \\{([^\\n]*)\\};`));
    for (const l of LANGS) assert.ok(m && new RegExp(`(^|[ ,{])${l}: '`).test(m[1]), `${k} 缺 ${l} 词条`);
  }
  assert.ok(SRC.includes('lines.push(E188_TENSE[l] || E188_TENSE.en, E188_NATAL[l] || E188_NATAL.en);'), '两条规则紧随「时间只向前」注入');
  const rt = { dateISO: '2026-12-28', hm: '11:45', weekday: 1, dayPart: 'morning', elapsed: [], city: '深圳', hour: 11 };
  const zhLock = SLIM.e171BuildSpaceLock('zh', { rt, anchor: '', seasonLabel: '冬' });
  const iFwd = zhLock.indexOf('时间只向前'), iTense = zhLock.indexOf('时态核对'), iNatal = zhLock.indexOf('本命星盘');
  assert.ok(iFwd > 0 && iTense > iFwd && iNatal > iTense, '时态核对 × 本命星盘须紧邻时间条款之后');
  assert.ok(zhLock.includes('既成事实') && zhLock.includes('严禁对已完成的行程再做出行叮嘱'), '时态核对语义在位');
  assert.ok(zhLock.includes('严禁加「今天你…」'), '本命星盘不加时间前缀语义在位');
  const PV = read('companion/personaVoice.mjs');
  assert.ok(PV.includes('去书面腔：聊祭日、告别、压力等沉重话题时，用平时说话般平实真诚的口吻陪伴'), '去书面腔规则在位');
  assert.ok(PV.includes('「一份很深沉的陪伴与牵挂」「另一片星空里」') && PV.includes('「今晚好好睡」「静谧的夜色」'), '慰问卡片套话与昼夜错乱禁例在位');
  // E177 防火墙标记不得因新增规则混入时空锁 / 常驻总纲（E177-① 同源锁）
  for (const l of LANGS) {
    const lock = SLIM.e171BuildSpaceLock(l, { rt, anchor: '', seasonLabel: '冬' });
    for (const m of E177_FIREWALL_MARKERS[l]) assert.equal(lock.includes(m), false, `${l} 时空锁不得混入防火墙标记「${m}」`);
  }
  assert.equal(PV.includes('[E178'), false, 'E178 合规块不得进入常驻总纲');
  assert.equal(rg('companion/e178Compliance.mjs').trim(), '', `companion/e178Compliance.mjs 在 ${BASE}..HEAD 须零字节改动`);
});

/* ── ⑤ 六大禁区零改动守卫（提交区间版）+ 链段接入 ──────────────────────── */
test('E188-⑤ 六大禁区零改动守卫：server.js / api/ / billing/ / lib/commercial/ / db/ / companion/e178Compliance.mjs 按 db2c99e..HEAD 零字节改动；业务改动仅限军令五文件；链段 134', () => {
  const FORBIDDEN = ['server.js', 'api', 'billing', 'lib/commercial', 'db', 'companion/e178Compliance.mjs'];
  assert.equal(rg(...FORBIDDEN).trim(), '', `六大禁区在 ${BASE}..HEAD 须零字节改动`);
  const ALLOWED = new Set(['web/src/lib/resonanceI18n.mjs', 'web/src/lib/e1641GeoMemory.mjs', 'companion/routes.mjs', 'companion/personaVoice.mjs', 'companion/e171PromptSlim.mjs']);
  const changed = names().split('\n').map((s) => s.trim()).filter(Boolean)
    .filter((p) => !p.startsWith('web/dist/') && !p.startsWith('test/') && p !== 'package.json');
  assert.deepEqual(changed.filter((p) => !ALLOWED.has(p)), [], `业务改动超出军令五文件：${changed.filter((p) => !ALLOWED.has(p)).join(',')}`);
  const PKG = JSON.parse(read('package.json'));
  const fast = PKG.scripts['test:fast'], astro = PKG.scripts['test:astro'];
  const TAIL = 'test/audit-e187-wealth-once-preserve-and-cache-restore.test.mjs ' + SELF;
  assert.equal(fast.split(TAIL).length, 2, 'test:fast 须接入且仅接入一次（续接 e187 同一末段）');
  assert.equal(astro.split(TAIL).length, 2, 'test:astro 须接入且仅接入一次（续接 e187 同一末段）');
  assert.equal(astro.split('&&').length, 134, 'test:astro 链段数须保持 134');
});
