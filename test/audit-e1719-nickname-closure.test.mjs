/**
 * audit-e1719-nickname-closure.test.mjs —— E171.9 军令闸门（全 Mock：零真模型 / 零真库 / 零网络）
 * 用户昵称全链路闭环：缘分表单本人同步 × 六语自报捕获 × 优先级与黑名单闸 × 云端安全回读
 *   ① 优先级死锁（chat > form > cloud）＋ 旧版存储向下兼容
 *   ② 缘分双人表单严格隔离（仅本人栏）
 *   ③ 六语占位词黑名单拒存
 *   ④ 六语自报捕获
 *   ⑤ 云端安全回读 × 缺列静默降级 × 表单来源云端写回护栏
 *   ⑥ 红线与预算守卫（birth.date 零注入 · 无昵称零增幅 · E171_BUDGET 零回弹）
 * 执行命令：node --test test/audit-e1719-nickname-closure.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createPersonaVoice } from '../companion/personaVoice.mjs';

const ROOT = join(import.meta.dirname, '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const mod = (p) => import(pathToFileURL(join(ROOT, p)).href);
const UNM = await mod('web/src/lib/userNameMemory.mjs');

const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
const APP = read('web/src/App.tsx');
const ROUTES = read('companion/routes.mjs');
const PV = read('companion/personaVoice.mjs');

class MapStore {
  constructor(seed = {}) { this.m = new Map(Object.entries(seed)); }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i]; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
const SIG = '1990-05-03|08:30|31.23|121.47|8';
const keyOf = (sig) => UNM.userNameProfileKey(sig || 'anon');

/* personaVoice 工厂（与 audit-e1715 同款只读抽取 ctx；safeFetch 注入 Mock） */
const CC = read('companion/chatContext.mjs');
const grab = (name) => { const i = CC.indexOf(`const ${name} = {`); const j = CC.indexOf('};', i) + 1; return (0, eval)(`(${CC.slice(i + `const ${name} = `.length, j)})`); };
const CTX = { FAM_SIGN_ZH: grab('FAM_SIGN_ZH'), FAMILIAR_CHAT_PERSONA: grab('FAMILIAR_CHAT_PERSONA'), FAMILIAR_PERSONA_LOCK: grab('FAMILIAR_PERSONA_LOCK'), FAM_LANG_NAME: grab('FAM_LANG_NAME') };
const makePv = (safeFetch) => createPersonaVoice({ ...CTX, safeFetch });
const BASE = { ip: 'Sophia', name: 'Sophia', lang: 'zh', mode: 'girlfriend', natal: {}, fortune: undefined, tarot: undefined, dailyTarot: null, trine: undefined, recentReport: undefined, genderCtx: undefined, activeMood: null, geoZone: undefined, livingContext: null, wellnessRx: null, wealthBlockText: '', clientTime: undefined, nameQuotaUsed: 0, emotionSignal: null, lastMicroAction: null, realtimeLock: undefined, localeLockHead: undefined, voiceCard: '', e171: { travel: false, lifestyle: false, weather: false, dailyCraft: false, emotion: false, tarot: false, deepEmotion: false, styleAsk: false } };
const build = (displayName, over = {}) => makePv(async () => ({ ok: false, json: async () => [] })).buildFamiliarChatSystemPrompt({ ...BASE, displayName, ...over });

/* ═══════════════ ① 优先级死锁 ＋ 旧版兼容 ═══════════════ */
test('E171.9-① 优先级死锁：form 可被 chat 覆盖；chat 锁定后表单/云端不得覆盖；对话改口可更新；旧版存储平滑兼容', () => {
  const st = new MapStore();
  assert.equal(UNM.rememberUserName(st, SIG, '小马', 'form', 1000), true, 'form 首次写入');
  assert.equal(UNM.readUserNameProfile(st, SIG).source, 'form');
  assert.equal(UNM.readUserNameProfile(st, SIG).nameCapturedAt, 1000);
  // chat 覆盖 form
  assert.equal(UNM.rememberUserName(st, SIG, '山子', 'chat', 2000), true, 'chat 须可覆盖 form');
  let p = UNM.readUserNameProfile(st, SIG);
  assert.equal(p.displayName, '山子'); assert.equal(p.source, 'chat'); assert.equal(p.nameCapturedAt, 1000, '首捕时间保留'); assert.equal(p.updatedAt, 2000);
  // chat 锁定 ⇒ 表单再提交别的名字绝不覆盖
  assert.equal(UNM.rememberUserName(st, SIG, '阿强', 'form', 3000), false, 'chat 锁定后 form 新昵称须被拒');
  assert.equal(UNM.rememberUserName(st, SIG, '老王', 'cloud', 3000), false, 'chat 锁定后 cloud 不得覆盖');
  p = UNM.readUserNameProfile(st, SIG);
  assert.equal(p.displayName, '山子', '仍为对话自报昵称'); assert.equal(p.updatedAt, 2000, '被拒写入不留痕');
  // 同名幂等
  assert.equal(UNM.rememberUserName(st, SIG, '山子', 'form', 4000), true, '同名 form 幂等成功');
  assert.equal(UNM.readUserNameProfile(st, SIG).updatedAt, 2000);
  // 对话里再次显式改口 ⇒ 允许更新
  assert.equal(UNM.writeUserNameProfile(st, SIG, '老顾', 5000), true, '对话改口须更新');
  p = UNM.readUserNameProfile(st, SIG);
  assert.equal(p.displayName, '老顾'); assert.equal(p.source, 'chat'); assert.equal(p.nameCapturedAt, 1000);
  // cloud 只补空：本机已有 form 昵称 ⇒ 云端不得顶替
  const st2 = new MapStore();
  UNM.rememberUserName(st2, SIG, '表单名', 'form', 100);
  assert.equal(UNM.rememberUserName(st2, SIG, '云端名', 'cloud', 200), false, '本机已有昵称时 cloud 只补空不覆盖');
  assert.equal(UNM.readUserNameProfile(st2, SIG).displayName, '表单名');
  assert.equal(UNM.rememberUserName(st2, 'SIG-X', '云端名', 'cloud', 200), true, '本机无档时 cloud 回填');
  assert.equal(UNM.readUserNameProfile(st2, 'SIG-X').source, 'cloud');
  // 旧版对象档（无 source 字段）⇒ 视同已有记录平滑解析，不丢数据
  const st3 = new MapStore({ [keyOf(SIG)]: JSON.stringify({ chartSig: SIG, displayName: '旧档名', nameCapturedAt: 7, updatedAt: 7 }) });
  const p3 = UNM.readUserNameProfile(st3, SIG);
  assert.ok(p3 && p3.displayName === '旧档名' && p3.source === 'chat', '旧版对象档须平滑解析（E118 时代仅对话可写 ⇒ 视同 chat）');
  assert.equal(UNM.rememberUserName(st3, SIG, '新表单名', 'form', 9), false, '旧档昵称受同等保护');
  // 旧版纯字符串昵称（裸文本 / JSON 字符串）⇒ 平滑解析
  for (const raw of ['阿明', '"阿明"']) {
    const st4 = new MapStore({ [keyOf(SIG)]: raw });
    const p4 = UNM.readUserNameProfile(st4, SIG);
    assert.ok(p4 && p4.displayName === '阿明' && p4.source === 'chat', `旧版纯字符串「${raw}」须解析为既有昵称`);
  }
  // 既有 fail-soft 语义不变
  assert.equal(UNM.rememberUserName(null, SIG, '山子', 'form'), false, 'null store ⇒ false');
  assert.equal(UNM.rememberUserName(st, SIG, 'N'.repeat(21), 'chat'), false, '超长 ⇒ 拒写');
});

/* ═══════════════ ② 双人严格隔离 ═══════════════ */
test('E171.9-② 双人严格隔离：缘分双人表单仅提取本人昵称，对方/TA 昵称 0 渗入', () => {
  // 纯核层：同步函数只接收本人栏一个名字参数
  assert.ok(UNM.syncFormSelfName.length <= 4, 'syncFormSelfName 仅 (store, search, selfName, now)——无对方栏入参');
  assert.equal(/nameB|name2|partner|对方|TA 的/i.test(UNM.syncFormSelfName.toString()), false, '同步函数体内不得出现对方栏语义');
  const st = new MapStore();
  assert.equal(UNM.syncFormSelfName(st, '', '山子', 100), true, '本人昵称落档');
  const p = UNM.readUserNameProfile(st, 'anon');
  assert.ok(p && p.displayName === '山子' && p.source === 'form', '按 source=form 写入对话舱同键');
  const all = [...st.m.values()].join('|');
  assert.equal(all.includes('小白'), false, '对方昵称不得出现在任何存储值中');
  // 接线层：App.tsx 仅传本人栏 name1；同步语句同一代码块内零 name2
  assert.ok(APP.includes("syncFormSelfName(localStorage, window.location.search, name1);"), '表单提交须以本人栏 name1 单向同步');
  const i = APP.indexOf('E171.9（主公军令 2026-12-22）：本人昵称单向同步');
  const block = APP.slice(i, APP.indexOf('onSubmit(d1, d2,', i));
  assert.equal(/syncFormSelfName\([^)]*name2/.test(block), false, '同步调用严禁携带对方栏 name2');
  assert.ok(APP.includes('onSubmit(d1, d2, { t1, c1, t2, c2 }, { scene, nameA: name1, nameB: name2 });'), '双人表单既有提交路径零改动');
});

/* ═══════════════ ③ 六语黑名单拒存 ═══════════════ */
test('E171.9-③ 六语占位词黑名单：中/英/法/西/泰/越占位词全部拦截，且不覆写既有有效昵称', () => {
  const zh = ['我', '本人', '自己', '男', '女', '男方', '女方', '甲方', '乙方', '测试', '用户', '匿名', '无', '空', '主人', 'TA', '他', '她', 'A', 'B'];
  const en = ['me', 'Myself', 'self', 'user', 'test', 'guest', 'anonymous', 'anon', 'male', 'female', 'person a', 'person b', 'none', 'null', 'n/a'];
  const fr = ['moi', 'utilisateur', 'test', 'invité', 'anonyme', 'homme', 'femme'];
  const es = ['yo', 'usuario', 'prueba', 'invitado', 'anónimo', 'hombre', 'mujer'];
  const th = ['ฉัน', 'ผม', 'ผู้ใช้', 'ทดสอบ', 'ไม่ระบุ'];
  const vi = ['tôi', 'mình', 'người dùng', 'khách', 'ẩn danh', 'nam', 'nữ'];
  for (const [tag, list] of [['zh', zh], ['en', en], ['fr', fr], ['es', es], ['th', th], ['vi', vi]]) {
    for (const w of list) {
      assert.equal(UNM.sanitizeUserName(`  ${w}  `), null, `[${tag}] 占位词「${w}」须被清洗闸拦截`);
      assert.equal(UNM.sanitizeUserName(`「${w}」，`), null, `[${tag}] 带首尾标点的占位词「${w}」须被拦截`);
    }
  }
  // 拒存且不覆写既有有效昵称（表单与对话入口同闸）
  const st = new MapStore();
  UNM.rememberUserName(st, SIG, '山子', 'chat', 1);
  for (const w of ['本人', '男方', '女方', '测试', 'TA', 'me', 'moi', 'ฉัน', 'tôi']) {
    assert.equal(UNM.rememberUserName(st, SIG, w, 'form', 5), false, `占位词「${w}」form 须拒存`);
    assert.equal(UNM.rememberUserName(st, SIG, w, 'chat', 5), false, `占位词「${w}」chat 须拒存`);
  }
  assert.equal(UNM.readUserNameProfile(st, SIG).displayName, '山子', '既有有效昵称不被占位词覆写');
  // 对话捕获入口同闸
  for (const txt of ['叫我本人', '我的昵称是测试', 'Call me Myself', 'Appelle-moi moi']) assert.equal(UNM.extractUserNameIntent(txt), null, `「${txt}」须熔断`);
  // 清洗：首尾标点/空白剥除；正常昵称不误杀
  assert.equal(UNM.sanitizeUserName('  「山子」 ，'), '山子');
  assert.equal(UNM.sanitizeUserName(' Alex '), 'Alex');
  for (const n of ['山子', '老顾', '阿山', 'Alex', 'Marie', 'Somchai', 'สมชาย', 'Minh', 'Jean-Luc', 'Chloé']) assert.equal(UNM.sanitizeUserName(n), n, `正常昵称「${n}」不得误杀`);
  for (const bad of ['{oops', 'x', 'N'.repeat(21), '一二三四五六七八九', '', '   ']) assert.equal(UNM.sanitizeUserName(bad), null, `非法值「${bad}」须拦截`);
});

/* ═══════════════ ④ 六语自报捕获 ═══════════════ */
test('E171.9-④ 六语自报捕获：中文新增句式＋英/法/西/泰/越自报句式 100% 捕获', () => {
  const cases = [
    ['昵称是山子', '山子'], ['我的昵称是山子', '山子'], ['我名字叫老顾', '老顾'], ['以后叫我阿山', '阿山'], ['改叫我小马', '小马'], ['以后改叫我阿哲吧', '阿哲'],
    ['You can call me Alex', 'Alex'], ['My nickname is Marie', 'Marie'], ['I go by Sam', 'Sam'], ['call me North', 'North'],
    ['Appelle-moi Marie', 'Marie'], ["Je m'appelle Chloé", 'Chloé'], ['Mon surnom est Minou', 'Minou'], ["Tu peux m'appeler Léo", 'Léo'],
    ['Llámame Carmen', 'Carmen'], ['Me llamo Diego', 'Diego'], ['Mi apodo es Dieguito', 'Dieguito'], ['Puedes llamarme Carmen', 'Carmen'],
    ['เรียกฉันว่าสมชาย', 'สมชาย'], ['เรียกผมว่าสมศักดิ์', 'สมศักดิ์'], ['ชื่อเล่นฉันคือมะลิ', 'มะลิ'], ['ชื่อของฉันคือน้ำฝน', 'น้ำฝน'],
    ['Gọi mình là Minh', 'Minh'], ['Gọi tôi là Hoa', 'Hoa'], ['Tên mình là Bảo', 'Bảo'], ['Biệt danh của mình là Cún', 'Cún'],
  ];
  for (const [txt, want] of cases) assert.equal(UNM.extractUserNameIntent(txt), want, `「${txt}」须捕获「${want}」（实得 ${UNM.extractUserNameIntent(txt)}）`);
  // 既有矩阵零破坏
  assert.equal(UNM.extractUserNameIntent('我叫江山'), '江山');
  assert.equal(UNM.extractUserNameIntent('以后叫我小雅啦'), '小雅');
  assert.equal(UNM.extractUserNameIntent('My name is Emma'), 'Emma');
  assert.equal(UNM.extractUserNameIntent('我是射手座'), null);
  assert.equal(UNM.extractUserNameIntent('I am a student'), null);
});

/* ═══════════════ ⑤ 云端安全回读 × 缺列降级 × 写回护栏 ═══════════════ */
test('E171.9-⑤ 云端安全回读：登录态空 displayName 从云端回读并注入提示词、随 done 帧回传；缺列静默降级零报错；表单来源不覆盖云端对话自报', async () => {
  const BIRTH = '1990-05-03';
  // A. 列就绪：云端有值 ⇒ 回读 ⇒ 形状＋占位词闸 ⇒ 注入既有「主人名字」槽位
  let cloud = '山子'; const callsA = [];
  const pvA = makePv(async (url, init) => { callsA.push({ url, init }); return { ok: true, status: 200, json: async () => [{ display_name: cloud }] }; });
  assert.equal(await pvA._e118ReadCloudDisplayName('user-1'), '山子');
  assert.ok(callsA[0].url.includes('/rest/v1/user_profiles?user_id=eq.user-1&select=display_name'), '回读须为独立 GET（不并入权益主查询）');
  const routeName = (bodyName, uid, cloudName) => { const n = pvA._e118DisplayName(bodyName); return n || (uid ? pvA._e118DisplayName(cloudName) : null); };
  assert.equal(routeName(undefined, 'user-1', '山子'), '山子', '登录态＋空 displayName ⇒ 取云端昵称');
  assert.equal(routeName(undefined, null, '山子'), null, '匿名 ⇒ 不回读');
  assert.equal(routeName('老顾', 'user-1', '山子'), '老顾', '请求体昵称优先于云端');
  assert.equal(routeName(undefined, 'user-1', '本人'), null, '云端占位词 ⇒ 过闸拒绝');
  const withCloud = build('山子'); const noName = build(null);
  assert.ok(withCloud.includes('主人名字：【山子】（永久记忆'), '云端昵称须复用既有「主人名字」槽位');
  assert.equal(noName.includes('主人名字'), false, '无昵称 ⇒ 身份块不注入');
  for (const t of [withCloud, noName]) assert.equal(t.includes(BIRTH), false, '明文出生年月日不得进入提示词');
  // 接线：路由回读行 / 构造器并入 / done 帧回传 / 前端回填
  assert.ok(ROUTES.includes("const _e1719CloudName = (!_e1719BodyName && auth.userId) ? _e118DisplayName(await _e118ReadCloudDisplayName(auth.userId)) : null;"), '路由须登录态且空 displayName 时回读云端');
  assert.ok(ROUTES.includes('let _e118Name = _e1719BodyName || _e1719CloudName;') && ROUTES.includes('displayName: _e118Name,'), '回读昵称须并入提示词昵称槽位');
  assert.ok(ROUTES.includes('resolvedDisplayName: _e1719CloudName || undefined,'), 'done 帧须回传 resolvedDisplayName（无回读 ⇒ 字段省略）');
  assert.ok(SHEET.includes("rememberUserName(ls, sessionSigRef.current, String(j.resolvedDisplayName), 'cloud')"), '前端须按 cloud 来源静默回填');
  assert.ok(SHEET.includes('displayNameSource,') && ROUTES.includes("onlyIfEmpty: body.displayNameSource === 'form'"), '昵称来源须随行上行');
  // B. 列不存在（PostgREST 42703 ⇒ 400）⇒ 静默降级：空串、零抛错、提示词照常生成
  const pvB = makePv(async () => ({ ok: false, status: 400, json: async () => ({ code: '42703', message: 'column does not exist' }) }));
  assert.equal(await pvB._e118ReadCloudDisplayName('user-1'), '', '缺列 ⇒ 空串');
  let threw = false; try { await pvB._e118SyncDisplayName('user-1', '山子'); } catch { threw = true; }
  assert.equal(threw, false, '缺列时云端双写须静默跳过（零抛错）');
  assert.equal(build(null).includes('主人名字'), false, '缺列降级后对话提示词照常生成（无身份块）');
  const pvC = makePv(async () => { throw new Error('network down'); });
  assert.equal(await pvC._e118ReadCloudDisplayName('user-1'), '', '查询异常 ⇒ 空串');
  // C. 写回护栏：form 来源仅在云端为空时落库；chat 来源照常直写
  const run = async (cloudVal, name, opt) => { const patches = []; const pv = makePv(async (url, init) => { if ((init || {}).method === 'PATCH') { patches.push(JSON.parse(init.body)); return { ok: true, json: async () => [{ display_name: name }] }; } return { ok: true, json: async () => (cloudVal ? [{ display_name: cloudVal }] : []) }; }); await pv._e118SyncDisplayName('user-1', name, opt); return patches; };
  assert.equal((await run('老顾', '表单名', { onlyIfEmpty: true })).length, 0, '云端已有对话自报称呼 ⇒ 表单昵称不得覆盖');
  assert.equal((await run('', '表单名', { onlyIfEmpty: true })).length, 1, '云端为空 ⇒ 表单昵称顺手落库');
  assert.equal((await run('老顾', '山子')).length, 1, '对话自报（chat）⇒ 照常直写云端');
  assert.equal((await run(null, '表单名', { onlyIfEmpty: true })).length, 1, '缺列（读空）⇒ 仍尝试写入并静默失败，不阻塞');
});

/* ═══════════════ ⑥ 红线与预算守卫 ═══════════════ */
test('E171.9-⑥ 红线与预算：birth.date 零注入 · 无昵称零 Token 增幅 · 常驻总纲身份槽位原文未动 · E171_BUDGET 零回弹', () => {
  const BIRTH = '1996-08-17';
  const over = { clientTime: { localISO: '2026-12-22T14:00', timezone: 'Asia/Shanghai', formattedLocalTime: '12月22日 14:00' } };
  for (const lang of ['zh', 'en', 'fr', 'es', 'th', 'vi']) {
    const anon = build(null, { ...over, lang });
    assert.equal(anon.includes(BIRTH), false, `${lang} 明文 birth.date 不得进入提示词`);
    assert.equal(anon.includes('主人名字'), false, `${lang} 无昵称 ⇒ 身份块不注入`);
    assert.equal(anon.length, build(undefined, { ...over, lang }).length, `${lang} 无昵称时零 Token 增幅`);
    const named = build('山子', { ...over, lang });
    assert.ok(named.includes('【山子】') && named.includes(BIRTH) === false, `${lang} 有昵称 ⇒ 仅名字进提示词`);
  }
  // 既有「主人名字」槽位原文逐字未动（仅复用，零新增常驻说明文案）
  assert.ok(PV.includes("- 主人名字：【${displayName}】（永久记忆，跨日/跨会话恒有效；告知新名以最新为准）。绝对严禁再问「怎么称呼你」「你叫什么名字」等失忆问句。"), '身份块首行原文未动');
  assert.ok(PV.includes('- 唤名铁律（E142.1 军令，违反即失败）：平时不称呼名字；'), '唤名铁律原文未动');
  assert.equal((PV.match(/主人名字/g) || []).length, 1, '常驻总纲「主人名字」槽位仍唯一');
  // 隐私物理隔离：路由回读仅取 display_name 一列
  assert.ok(PV.includes('&select=display_name&limit=1'), '云端回读只取昵称列');
  // E171 预算闸零回弹（原闸门整文件重跑）
  const r = spawnSync(process.execPath, ['--test', join(ROOT, 'test/audit-e171-prompt-slimming.test.mjs')], { encoding: 'utf8' });
  assert.equal(r.status, 0, `E171 预算闸须全绿：\n${(r.stdout || '').split('\n').filter((l) => /^not ok|须|超/.test(l)).slice(0, 8).join('\n')}`);
  assert.equal(/PAYMENT_MODE=(?!sandbox)/.test((() => { try { return read('.env'); } catch { return ''; } })()), false, 'PAYMENT_MODE 仍为 sandbox');
});
