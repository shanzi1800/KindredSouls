/**
 * audit-e1635-locale-lock.test.mjs —— E163.5 账号级首次付费语种永久锁 × 未付费严禁显灵宠/对话框门禁 × 6 语种权威字典
 * （主公军令 2026-12-05）
 * ═══════════════════════════════════════════════════════════════════════════
 * 四刀守备：
 *   刀一  SQL 迁移（user_locale_locks，RLS 仅本人 SELECT）＋首付 Write-Once 落锁（webhook/沙盒同键 metadata.locale）
 *        ＋ /api/me（hasPaidEntitlement / lockedLocale）＋灵宠接口 403 硬门禁（封 sandbox_green / familiar_proof）
 *        ＋语种强制覆写中间件＋reset-purchase 清锁
 *   刀二  前端门禁联动（首页灵宠只认 /api/me）＋付费前明示条＋锁定态胶囊/气泡＋沙盒复位清快照＋退款政策六语条款
 *   刀三  权威字典三键六语（{lang} 代入语种原生名称）＋泰语受控换行
 *   刀四  本闸门入编（全链 132 段；e1635 位于 audit-e163 后、audit-e40 前）
 * 🔴 链位自保：入编于 audit-e163-chat-intellect 后、audit-e40-compat 前（e40 恒 len-2；全链 131→132 段）。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readServerWithCompanion } from './tools/companion_src.mjs'; // 🧠 E166.2 后继化：灵宠段已纯搬家至 companion/（源码文本断言改读拼合视图，断言未动）

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SERVER = readServerWithCompanion();
const APP = read('web/src/App.tsx');
const CSS = read('web/src/App.css');
const HOME = read('web/src/components/FamiliarHomeCard.tsx');
const WEALTH = read('web/src/pages/WealthReportPage.tsx');
const SHEET = read('web/src/components/FamiliarChatSheet.tsx');
const NOTICE = read('web/src/components/E1635PrepayNotice.tsx');
const SYNC = read('web/src/lib/e1635AccountSync.ts');
const SQL = read('db/e1635_account_locale_lock.sql');
const PKG = JSON.parse(read('package.json'));
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];

const L = await import('../web/src/lib/e1635LocaleLock.mjs');
const SB = await import('../lib/sandboxPayment.mjs');
const LEGAL = await import('../web/src/i18n/legalTerms.mjs');

test('E163.5-1 刀三：权威字典三键六语逐语在位，{lang} 代入语种原生名称', () => {
  for (const key of ['locale_lock_prepay_notice', 'locale_locked_tooltip', 'locale_locked_badge']) {
    for (const lang of LANGS) {
      const txt = L.E1635_I18N[key][lang];
      assert.ok(typeof txt === 'string' && txt.trim().length > 0, `${key}[${lang}] 须非空`);
      if (key !== 'locale_locked_badge') assert.ok(txt.includes('{lang}'), `${key}[${lang}] 须含 {lang} 占位符`);
      assert.equal(/[\u4e00-\u9fff]/.test(txt) && lang !== 'zh', false, `${key}[${lang}] 不得混入中文`);
    }
  }
  assert.deepEqual(L.E1635_LANG_SELF, { zh: '中文', en: 'English', fr: 'Français', es: 'Español', th: 'ไทย', vi: 'Tiếng Việt' }, '语种原生名称逐字');
  for (const lang of LANGS) {
    const out = L.e1635Text('locale_lock_prepay_notice', lang);
    assert.ok(out.includes(L.E1635_LANG_SELF[lang]) && !out.includes('{lang}'), `${lang} 取词须代入原生名称且零残留占位符`);
  }
  assert.equal(L.e1635Text('locale_locked_badge', 'zh'), '语种已永久锁定');
  assert.equal(L.e1635Text('locale_locked_badge', 'en'), 'Language Locked');
  assert.equal(L.e1635Text('locale_locked_badge', 'xx'), 'Language Locked', '非法语种回退 en');
  assert.equal(L.e1635Text('nope', 'zh'), '');
});

test('E163.5-2 语种归一：仅收六语两位小写', () => {
  assert.equal(L.e1635NormLocale(' ZH '), 'zh');
  assert.equal(L.e1635NormLocale('th-TH'), 'th');
  assert.equal(L.e1635NormLocale('pt'), '');
  assert.equal(L.e1635NormLocale(''), '');
  assert.equal(L.e1635NormLocale(null), '');
  assert.equal(L.e1635NormLocale(42), '');
});

test('E163.5-3 刀一：hasPaidEntitlement —— 新四档 SKU / 按盘 once 名单 / 历史权益位全认，纯免费与过期位不认', () => {
  const now = new Date('2026-12-05T12:00:00Z');
  const yes = [
    { kindred_vip_annual: true },
    { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: '2027-01-04T00:00:00Z' },
    { single_report: true },
    { resonance_bundle_3: true },
    { resonance_bundle_pairs: [{ sig: 'a|b' }] },
    { wealth_once_charts: ['1990-01-01|12:00|x'] },
    { compatibility_once_charts: ['a#romance'] },
    { tarot_daily_once_charts: ['k'] },
    { wealth_once: true }, { compatibility_once: true },
    { wealth_monthly_report: true }, { wealth_yearly_report: true },
    { all_pass_yearly: true, all_pass_expires_at: '2027-06-01T00:00:00Z' },
    { star_monthly_vip: true, star_monthly_wealth_allowance: 3, star_monthly_wealth_used: 1 },
  ];
  for (const p of yes) assert.equal(L.e1635HasPaidEntitlement(p, now), true, `应认付费：${JSON.stringify(p)}`);
  const no = [
    {}, null, undefined,
    { kindred_pass_monthly: true, kindred_pass_monthly_expires_at: '2026-01-01T00:00:00Z' },
    { kindred_vip_annual: false },
    { wealth_once_charts: [] }, { resonance_bundle_pairs: [] },
    { all_pass_yearly: true, all_pass_expires_at: '2026-01-01T00:00:00Z' },
    { star_monthly_vip: true, star_monthly_wealth_allowance: 2, star_monthly_wealth_used: 2 },
    { some_unknown_flag: true },
  ];
  for (const p of no) assert.equal(L.e1635HasPaidEntitlement(p, now), false, `不应认付费：${JSON.stringify(p)}`);
});

test('E163.5-4 刀一：内存栈 Write-Once —— 首付落锁、复购/升档永不覆盖、重置可清', async () => {
  const st = L.createLocaleLockStore({ memory: true });
  assert.equal((await st.read('u1')).lock, null, '未付费无锁');
  const a = await st.writeOnce('u1', 'zh', 'resonance_bundle_3');
  assert.equal(a.written, true);
  assert.equal((await st.read('u1')).lock.lockedLocale, 'zh');
  assert.equal((await st.read('u1')).lock.firstOrderSku, 'resonance_bundle_3');
  const b = await st.writeOnce('u1', 'en', 'kindred_vip_annual');
  assert.equal(b.written, false, '已锁永不覆盖');
  assert.equal((await st.read('u1')).lock.lockedLocale, 'zh', '仍为首付语种');
  const c = await st.writeOnce('u2', 'pt', 'single_report');
  assert.equal(c.written, false, '非法语种不落锁');
  assert.equal((await st.read('u2')).lock, null);
  await st.clear('u1');
  assert.equal((await st.read('u1')).lock, null, '沙盒重置清锁');
});

test('E163.5-5 刀一：REST 栈 —— POST resolution=ignore-duplicates（ON CONFLICT DO NOTHING）/ 409 保留 / 表缺席 unavailable', async () => {
  const calls = [];
  let next = { status: 201, body: null };
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    if (String(url).includes('?user_id=eq.')) return { ok: true, status: 200, json: async () => [{ locked_locale: 'th', locked_at: 't', first_order_sku: 'single_report' }] };
    return { ok: next.status < 400, status: next.status, json: async () => next.body, text: async () => '' };
  };
  const st = L.createLocaleLockStore({ baseUrl: 'https://sb.example', apiKey: 'k', fetchImpl });
  const r = await st.read('u9');
  assert.deepEqual(r.lock, { lockedLocale: 'th', lockedAt: 't', firstOrderSku: 'single_report' });
  const w = await st.writeOnce('u9', 'en', 'single_report');
  const post = calls.find((c) => c.init && c.init.method === 'POST');
  assert.ok(post, '须发 POST');
  assert.equal(post.url, 'https://sb.example/rest/v1/user_locale_locks');
  assert.match(post.init.headers.Prefer, /resolution=ignore-duplicates/);
  assert.deepEqual(JSON.parse(post.init.body).locked_locale === 'en' && typeof JSON.parse(post.init.body).user_id === 'string', true);
  assert.equal(w.written, true);
  next = { status: 409, body: null };
  const k = await st.writeOnce('u9', 'fr', 'kindred_vip_annual');
  assert.equal(k.ok && k.written === false && k.kept === true, true, '409 ⇒ 已锁保留');
  const bad = L.createLocaleLockStore({ baseUrl: 'https://sb.example', apiKey: 'k', fetchImpl: async () => ({ ok: false, status: 404, json: async () => ({}), text: async () => '' }) });
  const u = await bad.read('u1');
  assert.equal(u.unavailable, true, '表缺席 ⇒ unavailable（调用方 fail-open）');
  const uw = await bad.writeOnce('u1', 'zh', 'single_report');
  assert.equal(uw.unavailable && uw.written === false, true, '表缺席写锁 ⇒ unavailable 不抛');
  const badRow = L.createLocaleLockStore({ baseUrl: 'https://sb.example', apiKey: 'k', fetchImpl: async () => ({ ok: true, status: 200, json: async () => [{ locked_locale: 'pt' }] }) });
  assert.equal((await badRow.read('u1')).lock, null, '非法语种行 ⇒ 视同无锁');
});

test('E163.5-6 刀一：SQL 迁移 —— user_locale_locks 主键 user_id ＋ RLS ＋ 仅本人 SELECT ＋ 零客户端写策略', () => {
  assert.match(SQL, /create table if not exists public\.user_locale_locks/i);
  assert.match(SQL, /user_id\s+uuid primary key/i);
  for (const col of ['locked_locale', 'locked_at', 'first_order_sku']) assert.ok(SQL.includes(col), `缺列 ${col}`);
  assert.match(SQL, /enable row level security/i);
  assert.match(SQL, /for select[\s\S]{0,80}using \(auth\.uid\(\) = user_id\)/i);
  for (const verb of ['for insert', 'for update', 'for delete', 'for all']) assert.equal(new RegExp(verb, 'i').test(SQL), false, `严禁客户端写策略：${verb}`);
  assert.match(SQL, /locked_locale in \('zh', 'en', 'fr', 'es', 'th', 'vi'\)/);
});

test('E163.5-7 刀一：首付语种随会话/事件 metadata 透传（沙盒自环与 Stripe Live 同键同形；缺省形态零变）', () => {
  const base = { secret: 's', plan: 'single_report', userId: 'u-1', email: 'a@b.c', origin: 'https://x', now: new Date() };
  const a = SB.buildSignedSandboxDispatch(base);
  assert.equal('locale' in a.session.metadata, false, '缺省不挂键');
  assert.equal('locale' in a.event.data.object.metadata, false, '缺省不挂键');
  const b = SB.buildSignedSandboxDispatch({ ...base, locale: 'EN ' });
  assert.equal(b.session.metadata.locale, 'en');
  assert.equal(b.event.data.object.metadata.locale, 'en');
  const c = SB.buildSignedSandboxDispatch({ ...base, locale: 'x1' });
  assert.equal('locale' in c.session.metadata, false, '非法语种不挂键');
});

test('E163.5-8 刀一：server —— /api/me 单一真源（hasPaidEntitlement ＋ lockedLocale）', () => {
  const i = SERVER.indexOf("app.get('/api/me', async (req, res) => {");
  assert.ok(i > 0, '/api/me 路由在位');
  // 🔴 后继化 E175（入编 2026-12-26）：/api/me 之后新增 E175 极薄三路由装配 ⇒ 2200 ⇒ 3600（断言未动，仅扩窗）
  const seg = SERVER.slice(i, i + 3600);
  assert.ok(seg.includes('hasPaidEntitlement: core ? core.e1635HasPaidEntitlement(plans, new Date()) : false'));
  assert.ok(seg.includes('lockedLocale: (lock && lock.lockedLocale) || null'));
  assert.ok(seg.includes('await _sandboxResolveUser(req)'), 'bearer 鉴权（userId 取自验签 token）');
  assert.ok(seg.indexOf("app.post('/api/familiar/adopt'") > 0, '/api/me 须在灵宠路由之前');
});

test('E163.5-9 刀一：webhook 首付落锁 Write-Once（权益落库成功后才执行；fail-open 不回滚权益）', () => {
  assert.ok(SERVER.includes('const _e1635Locale = String((session.metadata && session.metadata.locale)'), 'webhook 读 metadata.locale');
  const call = "try { await _e1635LockOnFirstPay(userId, _e1635Locale, _e1635FirstSku); } catch (_e1635e) {";
  assert.ok(SERVER.includes(call), 'webhook 落锁调用在位');
  // 🔴 12-05 真页血训：$4.99 单场景沿旧线上送 compatibility_once/wealth_once 别名 ⇒ 首单 SKU 须归一 single_report
  assert.ok(SERVER.includes("const _e1635FirstSku = plan === 'compatibility_once' || plan === 'wealth_once' ? 'single_report' : plan;"), '首单 SKU 别名归一 single_report');
  const iPatch = SERVER.indexOf("console.log('[webhook] ✅ PATCH 落库成功 user:'");
  assert.ok(SERVER.indexOf(call) > iPatch, '落锁须在权益 PATCH 之后');
  const iRes = SERVER.indexOf("res.json({ received: true });", iPatch);
  assert.ok(SERVER.indexOf(call) < iRes, '落锁须在成功回执之前');
  assert.ok(SERVER.includes("Prefer: 'resolution=ignore-duplicates, return=minimal'") || read('web/src/lib/e1635LocaleLock.mjs').includes("Prefer: 'resolution=ignore-duplicates, return=minimal'"), 'Write-Once 形制');
  // 沙盒收银台完成与 create-checkout 均透传首付语种
  assert.ok(SERVER.includes("locale: String((req.body || {}).locale || (req.body || {}).lang || '').trim().toLowerCase().slice(0, 2) || undefined"));
  assert.ok(SERVER.includes('locale: _e1635Locale, // 🔒 E163.5 刀一: 首付语种随沙盘会话'));
  assert.ok(SERVER.includes('_e1635Locale ? { locale: _e1635Locale } : {})'), 'Stripe Live 会话 metadata 同键');
});

test('E163.5-10 刀一：灵宠付费硬门禁 —— 封 sandbox_green / familiar_proof 绿道，匿名与未付费一律 403', () => {
  const i = SERVER.indexOf('async function resolveFamiliarChatAuth(req, body) {');
  const j = SERVER.indexOf('\n}\n', i);
  const fn = SERVER.slice(i, j);
  assert.equal(fn.includes("'sandbox_green'"), false, '沙盒匿名直通绿道已封');
  assert.equal(fn.includes("'familiar_proof'"), false, '本地灵宠档放行绿道已封');
  assert.ok(fn.includes("if (!token) {") && fn.includes("return { ok: false, httpStatus: 403, reason: 'NO_TOKEN' };"), '无 token ⇒ 403');
  assert.ok(fn.includes("return { ok: false, httpStatus: 403, reason: 'NO_ENTITLEMENT'"), '未付费 ⇒ 403');
  const route = SERVER.slice(SERVER.indexOf("async function familiarChatHandler(req, res) {"), SERVER.indexOf("async function familiarChatHandler(req, res) {") + 6000);
  assert.ok(route.includes('const auth = await resolveFamiliarChatAuth(req, body);'), 'chat 路由消费鉴权');
  assert.ok(SERVER.includes("code: 'E1635_PAID_REQUIRED'"), '403 专用错误码');
  // 认领与附属端点四路由均挂门禁
  for (const h of ["app.post('/api/familiar/adopt'", "app.get('/api/familiar/loops'", "app.post('/api/familiar/loops'", "app.post('/api/familiar/mood-log'"]) {
    const k = SERVER.indexOf(h);
    assert.ok(k > 0 && SERVER.slice(k, k + 700).includes('_e1635FamiliarGate(req, res)'), `${h} 须挂付费硬门禁`);
  }
  assert.equal((SERVER.match(/_e1635FamiliarGate\(req, res\)\)\) return/g) || []).length, 4, '四端点各一道');
  // 🔴 12-05 真页血训：loops ×2 / mood-log 门禁须先于登录判定（否则匿名得 401 而非 403）；chat 拒绝码须与四端点同义
  for (const h of ["app.get('/api/familiar/loops'", "app.post('/api/familiar/loops'", "app.post('/api/familiar/mood-log'"]) {
    const k = SERVER.indexOf(h);
    const seg = SERVER.slice(k, k + 700);
    const iGate = seg.indexOf('_e1635FamiliarGate(req, res)');
    assert.ok(iGate > 0 && iGate < seg.indexOf('_e129RequireUser(req)'), `${h} 付费门禁须先于登录判定（匿名亦 403）`);
  }
  const chat = SERVER.slice(SERVER.indexOf("app.post('/api/familiar/chat'"), SERVER.indexOf("app.post('/api/familiar/chat'") + 9000);
  assert.ok(chat.includes("code: _e1635Unpaid ? 'E1635_PAID_REQUIRED' : auth.reason"), 'chat 匿名/未付费拒绝码统一 E1635_PAID_REQUIRED');
  assert.ok(chat.includes("return res.status(_e1635Unpaid ? 403 : (auth.httpStatus || 402)).json({"), 'chat 未付费 ⇒ 403');
  assert.ok(SHEET.includes("403: t('familiar.chatNeedUnlock')"), '前端 403 ⇒ 需解锁话术');
});

test('E163.5-11 刀一：语种强制覆写中间件（全局单点；body locale/lang 与 URL ?lang= 一律覆写；fail-soft）', () => {
  const i = SERVER.indexOf('// 🔒 E163.5 刀一（主公军令 2026-12-05）：语种强制覆写锁 —— 全局单一注入点。');
  assert.ok(i > 0, '中间件在位');
  assert.ok(i < SERVER.indexOf("app.post('/api/sandbox/status'"), '中间件须早于业务路由');
  const seg = SERVER.slice(i, i + 1800);
  assert.ok(seg.includes('app.use(async (req, res, next) => {'));
  assert.ok(seg.includes("if (req.path === '/api/webhook' || req.path === '/api/me') return next();"), 'webhook/me 豁免');
  assert.ok(seg.includes('const lock = await _e1635ReadLock(uid);'));
  assert.ok(seg.includes('req.body.locale = locked;') && seg.includes('req.body.lang = locked;'), '请求体覆写');
  assert.ok(seg.includes("{ lang: locked, locale: locked }"), 'URL query 覆写');
  assert.ok(seg.includes('} catch (_) { /* fail-soft */ }'), 'fail-soft');
  // 内存栈仅沙盒态专用；生产未设 env ⇒ 恒走 REST
  assert.ok(SERVER.includes("memory: isSandboxPaymentMode(process.env) && process.env.E1635_LOCK_STORE === 'memory'"));
  assert.ok(SERVER.includes("${r.written ? '✅ 落锁' : '⏭ 已锁保留'}"), 'Write-Once 日志形制');
  // 沙盒重置清锁（live 态该端点 404 ⇒ 永无解锁/重置入口）
  const rpAt = SERVER.indexOf("app.post('/api/sandbox/reset-purchase'");
  const rp = SERVER.slice(rpAt, rpAt + 3600);
  assert.ok(rp.slice(0, 300).includes('if (!isSandboxPaymentMode(process.env)) return res.status(SANDBOX_DISABLED_STATUS)'), 'reset-purchase 仅沙盒态开放');
  assert.ok(rp.includes('await _e1635ClearLock(who.userId)'), 'reset-purchase 清锁');
});

test('E163.5-12 刀二：首页灵宠门禁收敛为 /api/me 单一真源（封 free_access 绿道与本地档放行）', () => {
  const i = HOME.indexOf('setPaidOk] = useState<boolean | null>(null);');
  const gate = HOME.slice(i, HOME.indexOf('const whisperText', i));
  assert.equal(gate.includes("params.get('free_access') === '1'"), false, 'E50 绿道放行已封');
  assert.equal(gate.includes('readFamiliarRecord(famStore, FAMILIAR_LS_KEY)'), false, 'E106 本地档放行已封');
  assert.ok(gate.includes("if (!session?.access_token) { if (alive) setPaidOk(false); return; }"), '匿名 ⇒ 拦截');
  assert.ok(gate.includes('const acct = await e1635FetchAccount(session.access_token'), '只认 /api/me');
  assert.ok(gate.includes('acct.userId === session.user.id && acct.hasPaidEntitlement'), '付费门槛＋账号一致双验');
  assert.ok(gate.includes("if (alive) setPaidOk(false); // fail-closed"), 'fail-closed 契约保留');
});

test('E163.5-13 刀二：付费前明示条挂载于 /result 与 /wealth/report 支付按钮下方（六语逐字取权威字典）', () => {
  assert.ok(NOTICE.includes("e1635Text('locale_lock_prepay_notice', loc)"), '取权威字典');
  assert.ok(NOTICE.includes('data-testid="e1635-prepay-notice"'));
  assert.ok(APP.includes("<E1635PrepayNotice lang={lang} />"), '/result 付费墙下');
  assert.ok(APP.indexOf('<E1635PrepayNotice lang={lang} />') > APP.indexOf('<PaywallCard lang={lang} loading={loading}'), '/result 明示条在支付按钮之后');
  assert.ok(WEALTH.includes('<E1635PrepayNotice lang={currentLang} />'), '/wealth/report 付费墙下');
  assert.ok(WEALTH.indexOf('<E1635PrepayNotice lang={currentLang} />') > WEALTH.indexOf('onPurchase={handlePurchase}\n            />'), '/wealth 明示条在支付按钮之后');
});

test('E163.5-14 刀二：锁定态胶囊（🔒 同盒零偏移）＋暗金气泡 ＋ 禁开语种弹窗 ＋ 登录后语种校准', () => {
  assert.ok(APP.includes('const e1635Locked = useE1635Lock();'));
  assert.ok(APP.includes('const toggleModal = () => setModalOpen(v => (e1635Locked ? false : !v));'), '已锁禁开弹窗');
  assert.ok(APP.includes('className="lang-switch lang-switch-locked"') && APP.includes('data-testid="e1635-lang-locked"'));
  assert.ok(APP.includes('className="lang-switch-sizer"') && APP.includes('className="lang-switch-lockface"'), 'sizer 复刻原文宽 ⇒ 容器零偏移');
  assert.ok(APP.includes('data-testid="e1635-lock-tooltip"') && APP.includes("e1635Text('locale_locked_tooltip', e1635Locked)"));
  assert.ok(APP.includes("e1635Text('locale_locked_badge', e1635Locked)"));
  assert.ok(APP.includes('e1635PreRenderSync();'), '首帧前校准');
  assert.equal((APP.match(/e1635ClearAccountSnapshot\(\); \/\/ 🔒 E163\.5/g) || []).length, 2, '/result 两处重置清快照');
  assert.ok(WEALTH.includes('e1635ClearAccountSnapshot(); //'), '/wealth 重置清快照');
  assert.ok(SYNC.includes("if (qLang && qLang !== locked) {") && SYNC.includes("u.searchParams.set('lang', locked);"), 'URL ?lang= 纠偏');
  assert.ok(SYNC.includes('await i18n.changeLanguage(locked);'), 'UI 语种校准');
  assert.ok(SYNC.includes("_sessionUserId(session?.user?.id) !== snap.userId"), '快照须属本会话账号');
  assert.ok(SYNC.includes("window.addEventListener(E1635_ACCOUNT_EVENT, onEv);"), '付讫刷新事件');
  assert.ok(CSS.includes('.page:has(.lang-switch-locked) > button.lang-switch:not(.lang-switch-locked) { visibility: hidden; }'));
  assert.ok(CSS.includes('.ks-e1635-lock-tip { position: absolute; top: 0; right: calc(100% + 38px);')); // 🔴 后继化（E163.8）：卡片改挂胶囊宿主（上沿平齐 × 右侧 38px），旧锚 top 56px/right 0 退役
  assert.ok(CSS.includes('html[lang="th"] .ks-e1635-prepay-notice { overflow-wrap: anywhere; line-height: 1.55; }'), '泰语受控换行');
});

test('E163.5-15 刀二：退款政策六语补入「首付永久锁语种，换语种需新邮箱」条款（条款页仍 9 节）', () => {
  const MARK = { zh: /新邮箱/, en: /new email address/, fr: /nouvelle adresse e-mail/, es: /nuevo correo electrónico/, th: /อีเมลใหม่/, vi: /email mới/ };
  const H = { zh: '退款政策', en: 'Refund Policy', fr: 'remboursement', es: 'reembolso', th: 'การคืนเงิน', vi: 'Hoàn tiền' };
  for (const lang of LANGS) {
    const doc = LEGAL.getLegalTermsDoc('terms', lang);
    assert.equal(doc.sections.length, 9, `terms[${lang}] 仍 9 节`);
    const sec = doc.sections.find((x) => x.h.includes(H[lang]));
    assert.ok(sec, `terms[${lang}] 须有退款政策节`);
    assert.ok(MARK[lang].test(sec.p), `terms[${lang}] 退款政策缺语种锁条款`);
    assert.ok(sec.p.includes('support@kindredsouls.online'), `terms[${lang}] 原支付联系句保留`);
  }
});

test('E163.5-16 账号态快照：解析守卫与 /api/me 拉取落盘（无 token ⇒ null）', async () => {
  assert.equal(L.e1635ParseAccount('not-json'), null);
  assert.equal(L.e1635ParseAccount(null), null);
  const a = L.e1635ParseAccount(JSON.stringify({ userId: 'u', hasPaidEntitlement: true, lockedLocale: 'pt', fetchedAt: 1 }));
  assert.equal(a.hasPaidEntitlement, true);
  assert.equal(a.lockedLocale, null, '非法语种归 null');
  assert.equal(await L.e1635FetchAccount('', {}), null);
  assert.equal(await L.e1635FetchAccount(null, {}), null);
  let hit = 0;
  const store = { setItem: () => { hit++; }, getItem: () => null, removeItem: () => {} };
  const acct = await L.e1635FetchAccount('tok', { storage: store, notify: false, fetchImpl: async () => ({ ok: true, json: async () => ({ userId: 'u1', hasPaidEntitlement: true, lockedLocale: 'en' }) }) });
  assert.deepEqual([acct.userId, acct.hasPaidEntitlement, acct.lockedLocale], ['u1', true, 'en']);
  assert.equal(hit, 1, '快照落盘');
  const miss = await L.e1635FetchAccount('tok', { fetchImpl: async () => ({ ok: false, json: async () => ({}) }) });
  assert.equal(miss, null, '鉴权失败 ⇒ null（调用方 fail-closed）');
});

test('E163.5-17 链位自保：入编于 audit-e163-chat-intellect 后、audit-e40-compat 前（e40 恒 len-2；全链 132 段）', () => {
  const script = PKG.scripts['test:astro'];
  const segs = script.split('&&').map((x) => x.trim()).filter(Boolean);
  assert.equal(segs.length, 134, `链总段数须为 133（E164 入编后 132→133；实为 ${segs.length}）`); // 🔴 后继化（E164 入编）：132→133   // 🔴 后继化（E165 入编，主公军令 2026-12-08）：全链 133→134（e165 居 audit-e164 后、audit-e40 前）
  const i163 = segs.findIndex((s) => s.includes('audit-e163-chat-intellect'));
  const i1635 = segs.findIndex((s) => s.includes('audit-e1635-locale-lock'));
  const i164 = segs.findIndex((s) => s.includes('audit-e164-companion-intelligence')); // 🔴 后继化（E164 入编）：e164 紧随 e1635
  const i40 = segs.findIndex((s) => s.includes('audit-e40-compat-synastry'));
  assert.ok(i163 >= 0 && i1635 === i163 + 1, 'e1635 须紧随 audit-e163 之后');
  const i165 = segs.findIndex((s) => s.includes('audit-e165-ritual-engine')); // 🔴 后继化（E165 入编）：e165 紧随 e164
  assert.ok(i164 === i1635 + 1 && i165 === i164 + 1 && i40 === i165 + 1, 'e164 须紧随 e1635、e165 须紧随 e164、audit-e40 须紧随 e165（e40 恒 len-2）');
  assert.ok(segs[segs.length - 2].includes('audit-e40-compat-synastry'), 'e40 恒 len-2');
  assert.ok(segs[segs.length - 1].startsWith('python3 '), 'python 终段 len-1');
  const nodeOnly = segs.filter((s) => s.startsWith('node --test'));
  assert.equal(nodeOnly.length, 133, `node --test 段须 131（E163.5 入编后 node-only 130→131；实得 ${nodeOnly.length}）`);   // 🔴 后继化（E164 入编）：node-only 131→132   // 🔴 后继化（E165 入编，主公军令 2026-12-08）：全链 133→134（e165 居 audit-e164 后、audit-e40 前）
});

/* ═══ E163.5-18 补刀（12-05 真页血训）：流式分片留白归一须保词边界 ═══ */
test('E163.5-18 补刀：灵宠对话流分片留白归一保词边界（空格分隔语种词间空格不被逐片 trim 吃掉；CJK/泰语零变）', async () => {
  const vm = await import('node:vm');
  const RA = await import('../web/src/lib/astralRhythmAction.mjs');
  const i = SERVER.indexOf('function _e144BreathingSplitSync(mod, t)');
  assert.ok(i > 0, '流中留白归一包装函数在位');
  const src = SERVER.slice(i, SERVER.indexOf('\n}\n', i) + 3);
  const ctx = { mod: RA }; vm.createContext(ctx);
  vm.runInContext(src + '\nthis.f = _e144BreathingSplitSync;', ctx);
  const f = ctx.f;
  const join = (chunks, m) => chunks.map((c) => f(m, c)).join('');
  // ① 英文按词分片 ⇒ 拼回逐字保空格（此前实锤 "Today'sPriestesscardsaystheanswer"）
  const en = ['Today', "'s", ' Priestess', ' card', ' says', ' the', ' answer', ' is', ' inside', ' you.', ' What', "'s", ' on', ' your', ' mind', ' today', '?'];
  assert.equal(join(en, RA), "Today's Priestess card says the answer is inside you. What's on your mind today?", 'en 词边界保真');
  // ② 尾空白分片同样是词边界
  assert.equal(join(['Trust ', 'the ', 'first ', 'instinct.'], RA), 'Trust the first instinct.', '尾空白补回');
  // ③ 归一本体不变：\r\n 归一＋3+ 换行收敛＋连续空白收敛
  assert.equal(f(RA, 'hello\r\nworld'), 'hello\nworld', '\\r 清除');
  assert.equal(f(RA, 'a\n\n\n\nb'), 'a\n\nb', '3+ 换行收敛');
  assert.equal(f(RA, '  edge  '), ' edge ', '连续首尾空白收敛为单词边界空格');
  assert.equal(f(RA, '   '), ' ', '纯空白分片收敛为单空格（不丢词边界）');
  // ④ 中/泰分片（无首尾空白）字节级零变；核缺席 ⇒ 透传
  assert.equal(f(RA, '，我'), '，我');
  assert.equal(f(RA, 'คืนนี้'), 'คืนนี้');
  assert.equal(f(null, ' the'), ' the', '核缺席透传');
  assert.equal(f(RA, null), '', 'null fail-soft');
  assert.equal(typeof f(RA, 'x'), 'string');
});

/* ═══ E163.6（主公军令 2026-12-06）：/result 付费墙被语种锁提示挤压成左右分栏 · 几何位置闸（并入本闸门，链段数 132 不变） ═══ */
test('E163.6-19 /result 付费墙栈容器恒纵向：flexDirection column 包裹主卡＋语种锁提示条（横向 flex 即红）', () => {
  const a = APP.indexOf('<PaywallCard lang={lang} loading={loading}');
  const n = APP.indexOf('<E1635PrepayNotice lang={lang} />');
  assert.ok(a > 0 && n > a, '主卡在前、提示条在后');
  const styleStart = APP.lastIndexOf('style={{', a);
  const open = APP.lastIndexOf('<div', styleStart);
  const styleEnd = APP.indexOf('}}>', styleStart);
  assert.ok(open > 0 && styleStart > open && styleEnd > styleStart && styleEnd < a, '栈容器开标签定位');
  const tag = APP.slice(open, styleEnd + 3);
  assert.ok(tag.includes('data-testid="e1636-paywall-stack"'), '栈容器须带 e1636-paywall-stack（真页几何探针锚点）');
  assert.ok(/display:\s*'flex'/.test(tag) && /flexDirection:\s*'column'/.test(tag), '栈容器须显式 flexDirection: column（12-06 线上实锤：缺此键 ⇒ 主卡被挤成左半宽、提示条并排右侧）');
  assert.ok(/alignItems:\s*'center'/.test(tag) && /justifyContent:\s*'center'/.test(tag), '纵横居中');
  assert.ok(!APP.slice(styleEnd + 3, a).includes('<div'), '主卡须为栈容器直接子级');
  assert.ok(!APP.slice(a, n).includes('</div>'), '提示条须与主卡同级（同栈纵向堆叠）');
  // 🔴 后继化：/wealth/report 参照页宿主为块级流（无 display:flex）⇒ 提示条天然落于主卡下方
  const wh = WEALTH.indexOf('<E1635PrepayNotice lang={currentLang} />');
  const wOpen = WEALTH.lastIndexOf('<div ref={paywallRef}>', wh);
  assert.ok(wh > 0 && wOpen > 0 && wh - wOpen < 1200, '/wealth/report 参照宿主 <div ref={paywallRef}> 在位');
});

test('E163.6-20 提示条样式对齐 /wealth/report：复合选择器压过 .ai-insight p（12px 暗金／行高 1.55）＋ 几何探针锚点在位', () => {
  // 12-06 真页实锤：.ai-insight p (0,1,1) 压过单类名 (0,1,0) ⇒ /result 提示条渲染 13px 次要灰
  assert.ok(CSS.includes('.ai-insight p { font-size: 13px;'), '威胁规则在位（防被判死规则后误删对冲）');
  const i = CSS.indexOf('.ai-insight .ks-e1635-prepay-notice, .ks-e1635-prepay-notice {');
  assert.ok(i > 0, '复合选择器须在位');
  const rule = CSS.slice(i, CSS.indexOf('}', i));
  for (const decl of ['font-size: 12px', 'line-height: 1.55', 'margin: 10px auto 0', 'max-width: 360px', 'text-align: center', 'color: rgba(212,175,55,0.82)']) {
    assert.ok(rule.includes(decl), '提示条规则缺 ' + decl);
  }
  assert.equal((CSS.match(/^\.ks-e1635-prepay-notice \{/gm) || []).length, 0, '行首裸类名旧形态零残留（防主规则双写漂移；泰语受控换行规则另计）');
  assert.ok(APP.includes('data-testid="e1636-paywall-stack"') && APP.includes('<PaywallCard lang={lang} loading={loading}'), '/result 探针锚点');
  const PAYWALL = read('web/src/components/PaywallCard.tsx');
  const WPAYWALL = read('web/src/components/WealthPaywall.tsx');
  for (const id of ['e1636-paywall-card', 'e1636-paywall-cta', 'e1636-paywall-trust']) assert.ok(PAYWALL.includes('data-testid="' + id + '"'), '/result 付费卡探针锚点 ' + id);
  for (const id of ['e1636-wealth-paywall-card', 'e1636-wealth-paywall-trust']) assert.ok(WPAYWALL.includes('data-testid="' + id + '"'), '/wealth/report 付费卡探针锚点 ' + id);
});

test('E163.6-21 真页几何验收脚本在位：/result 三场景＋/wealth/report × 双视口 × 六语，G1～G8 断言齐备（getBoundingClientRect 真值）', () => {
  const V = read('scripts/e1636-verify.mjs');
  for (const needle of [
    '1440, 900, \'desktop\'', '390, 844, \'mobile\'', "'zh,en,fr,es,th,vi'", "'romance,business,friendship'",
    'getBoundingClientRect()', 'getComputedStyle(stack)', 'G1 付费墙栈容器 flex-direction＝column', 'G2 主卡实渲染宽 ≥ 切换坐标容器 × 90%',
    'G3 主卡与切换坐标同中心', 'G4 语种锁提示垂直堆叠于主卡正下方', 'G5 提示居中且横向完全落在主卡边界内', 'G7 页面零横向溢出', 'G8 提示条字号 /result ＝ /wealth/report',
    '/wealth/report?', 'e156-pills-paywall-', 'n.t >= c.b - 0.5', 'c.w >= s.w * 0.9', "g.dir === 'column'", 'process.exit(fail ? 1 : 0)',
  ]) assert.ok(V.includes(needle), '几何脚本缺 ' + needle);
  assert.ok(!V.includes('mintTesterSession') && !V.includes('reset-purchase'), '几何验收须纯匿名只读（零会话铸造、零落库）');
});

/* ═══ E163.8（主公军令 2026-12-06）：「语种已永久锁定」提示卡片锚点校准 —— 以胶囊为唯一参考系 ═══ */
test('E163.8-22 提示卡片挂载于胶囊宿主：宿主 → 锁定胶囊 → 卡片 同宿主（span.ks-e1635-lang-host）、卡片仅此一处、内页零语言胶囊', () => {
  const iHost = APP.indexOf('<span className="ks-e1635-lang-host" data-testid="e1635-lang-host">');
  const iCap = APP.indexOf('className="lang-switch lang-switch-locked"');
  const iTip = APP.indexOf('data-testid="e1635-lock-tooltip"');
  const iModal = APP.indexOf('{modalOpen && <LangModal');
  const iLanding = APP.indexOf("if (mode === 'landing') {");
  assert.ok(iLanding > 0 && iLanding < iHost && iHost < iCap && iCap < iTip && iTip < iModal, '首页段内 DOM 序：宿主 → 胶囊 → 卡片 → 语言弹窗');
  const hostBlock = APP.slice(iHost, iModal);
  assert.ok(hostBlock.includes('</button>'), '胶囊在宿主内');
  assert.ok(/<\/div>\s*\)\}\s*<\/span>\s*\)\}\s*\{modalOpen && <LangModal/.test(APP.slice(iTip, iModal + 40)), '卡片闭合于宿主内（不得再挂在 .page 上）');
  assert.equal((APP.match(/data-testid="e1635-lock-tooltip"/g) || []).length, 1, '卡片仅一处');
  assert.equal((APP.match(/className="lang-switch lang-switch-locked"/g) || []).length, 1, '锁定胶囊仅一处');
  assert.ok(hostBlock.includes('{e1635TipOpen && (') && !APP.includes('{e1635Locked && e1635TipOpen && ('), '开关随宿主收编（宿主本身受 e1635Locked 守卫）');
  assert.equal((APP.match(/className="lang-switch(?: |")/g) || []).length, 2, '语言胶囊仅首页两态（原态＋锁定态）');
  assert.equal((WEALTH.match(/lang-switch/g) || []).length, 0, '/wealth/report 零语言胶囊（右上角仅登录胶囊）');
});

test('E163.8-23 样式锚点：卡片以胶囊宿主为唯一参考系（≥640 左置 38px／上沿平齐；<640 回退正下方）；宿主锚点与 .lang-switch 逐值同源；零写死视口偏移', () => {
  const TIP = '.ks-e1635-lock-tip { position: absolute; top: 0; right: calc(100% + 38px); z-index: 9999; width: 280px;';
  assert.ok(CSS.includes(TIP), '基础规则：上沿平齐（top 0）× 右侧 38px（≈10mm）× 宽 280px × 高层级');
  assert.ok(!TIP.includes('vw') && !CSS.includes('top: 56px; right: 0'), '基础规则零视口单位（不随屏宽漂移）；旧锚（挂 .page、胶囊下方 56px）退役');
  assert.ok(CSS.includes('.ks-e1635-lang-host { position: absolute; top: 8px; right: 0; z-index: 9999; }'), '宿主接管 .lang-switch 基线锚点');
  assert.ok(CSS.includes('.ks-e1635-lang-host .lang-switch-locked { position: relative; top: auto; right: auto; }'), '胶囊在宿主内转 relative ⇒ 宿主 shrink-to-fit ＝ 胶囊盒');
  assert.ok(CSS.includes('@media (min-width: 1024px) { .ks-e1635-lang-host { position: fixed; top: 24px; right: 28px; } }'), '宿主接管 ≥1024 fixed 锚点');
  // 同源锁：宿主两档锚点须与 .lang-switch 既有规则逐值一致（胶囊换锚即红）
  assert.ok(CSS.includes('.lang-switch { position: absolute; top: 8px; right: 0;'), '同源①：<1024 绝对 top 8/right 0');
  assert.ok(/@media \(min-width: 1024px\) \{[\s\S]*?\.lang-switch \{\s*position: fixed;\s*top: 24px;\s*right: 28px;/.test(CSS), '同源②：≥1024 fixed top 24/right 28');
  const MOB = '@media (max-width: 639.98px) {\n  .ks-e1635-lock-tip { top: calc(100% + 10px); right: 0; width: min(280px, calc(100vw - 24px)); }\n}';
  const iMob = CSS.indexOf(MOB);
  assert.ok(iMob > CSS.indexOf(TIP), '手机回退块（胶囊正下方 10px、右沿对齐、宽 ≤ 100vw − 24px）在位且后置于基础规则');
  assert.ok(CSS.includes('html[lang="th"] :is(.ks-e1635-lock-tip-text, .ks-e1635-lock-tip-badge) { overflow-wrap: anywhere; line-height: 1.55; }'), '泰语受控折行');
  assert.ok(CSS.includes('.ks-e1635-lock-tip-text { color: rgba(245,245,250,0.88); font-size: 12px; line-height: 1.55; overflow-wrap: anywhere; word-break: break-word; }'), '正文暗色高可读＋受控折行（暗金暗色质感与文案零改动）');
});

test('E163.8-24 真页几何验收脚本在位：六语落锁真链 × 三视口（1440×900／640×900／390×844），G1～G7 断言齐备（getBoundingClientRect 真值）＋产线只读段', () => {
  const V = read('scripts/e1638-verify.mjs');
  for (const needle of [
    "1440, 900, 'desktop'", "640, 900, 'narrow'", "390, 844, 'mobile'", "'zh,en,fr,es,th,vi'",
    'getBoundingClientRect()', 'getComputedStyle(tip).position', 'Math.abs(g.tip.t - g.cap.t) <= 2', 'Math.abs((g.cap.l - g.tip.r) - 38) <= 2',
    'Math.abs(g.tip.t - g.cap.b - 10) <= 2', 'Math.abs(g.tip.r - g.cap.r) <= 2', 'g.tip.l >= 8 && g.tip.r <= g.cw - 8', 'g.sw <= g.cw',
    'fitOk(g.fit) && fitOk(g.fitText) && fitOk(g.fitBadge)', 'g.overlap.length === 0', 'g.hostEqCap === true', "e1635Text('locale_locked_tooltip', lang)",
    "e1635Text('locale_locked_badge', lang)", 'e1635-lang-host', 'L/lock-', '/api/sandbox/reset-purchase', '产线禁跑落锁段', '收口：+free 已复位为未付费未锁',
    "KS_E1638_TAG || 'after'", 'process.exit(fail ? 1 : 0)',
  ]) assert.ok(V.includes(needle), '几何脚本缺 ' + needle);
  assert.ok(V.includes("IS_PROD ? 'P' : 'L'") && V.includes("(IS_PROD ? s === 'P' : s === 'L')"), '产线恒禁落锁段（L 仅本地）');
});
