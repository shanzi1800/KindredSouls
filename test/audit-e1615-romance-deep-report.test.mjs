// 💞 E161.5（主公军令 2026-12-02）【E161.5 交互态复位与情爱深报升格微军令】闸门 ——
//   刀一：沙盒取消/关闭付费 ⇒ 支付锁复位（收银台总线订阅＋pageshow）× 切换坐标自动收起详盘抽屉＋折叠卡重挂载 × 情爱首付 URL 统一 ?scene=romance
//   刀二：情爱单次 $4.99 深报升格四章节（server 新管线：callAI 4000＋DATA LOCK＋称呼锁＋去凶锁＋缺章重试）
//   刀三：情爱缓存键升版 ROMANCE_ONCE_CACHE_VER（旧 4 句缓存作废；E160 永久缓存承接——回拨 48h 仍命中、无时间下界）
//   刀四：六语章节标题字典锁死（军令钦定逐字）＋ 前端章节标题渲染 ＋ 泰语 overflow 规则
//   零网络 / 零 LLM / 零子进程；真页验收见 scripts/e1615-verify.mjs。

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(REPO, p), 'utf8');
const mod = (p) => import(pathToFileURL(resolve(REPO, p)).href);

const SERVER = read('server.js');
const APP = read('web/src/App.tsx');
const CASHIER = read('web/src/components/SandboxCashier.tsx');
const CSS = read('web/src/App.css');
const PKG = read('package.json');
const LIB = await mod('lib/resonance/romanceOnceI18n.mjs');
const LANGS = ['zh', 'en', 'fr', 'es', 'th', 'vi'];
const CJK = /[\u3400-\u9fff]/;
const between = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, `锚缺失：${a.slice(0, 60)}`); const j = s.indexOf(b, i); assert.ok(j > i, `锚缺失：${b.slice(0, 60)}`); return s.slice(i, j); };
const count = (s, a) => s.split(a).length - 1;
const code = (s) => s.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
/** 抽取 server.js 顶层函数（VM 抽取式消费者：源码切片 → new Function） */
const build = (src, name) => {
  const i = src.indexOf(`\nfunction ${name}(`);
  assert.ok(i >= 0, `${name} 抽取失败（函数锚点漂移？）`);
  const j = src.indexOf('\n}\n', i);
  assert.ok(j > i, `${name} 函数体抽取失败`);
  return new Function(`${src.slice(i + 1, j + 2)}\nreturn ${name};`)();
};

/* ═══════ 一 · 刀一：交互态复位 ═══════ */
test('E161.5-1 刀一 · 沙盒取消付费复位锁 × 切坐标收起详盘 × 情爱 URL 统一 ?scene=romance', () => {
  // A. 支付锁复位：订阅收银台开合总线（任意关闭路径 ⇒ loading／档位锁清零）＋ pageshow(bfcache) 复位
  assert.ok(code(APP).includes('subscribeSandboxCashier((v: unknown) => { if (v === null) e1615ResetPurchaseLock(); });'), '未订阅收银台关闭事件 ⇒ 取消付费后按钮卡死 ⏳');
  assert.ok(code(APP).includes("window.addEventListener('pageshow', onShow);"), 'pageshow 监听缺失（浏览器返回键自外部支付页回归）');
  assert.ok(code(APP).includes('if (e.persisted) e1615ResetPurchaseLock();'), 'pageshow persisted 未复位支付锁');
  assert.ok(code(APP).includes('const e1615ResetPurchaseLock = () => { setLoading(false); setActivePurchasePlan(false); };'), '复位函数须同时清 loading 与档位锁');
  assert.ok(code(APP).includes("import { dispatchCheckoutRoute, openSandboxCashier, subscribeSandboxCashier, SANDBOX_PAY_PATH } from './lib/sandboxCheckout.mjs';"), 'subscribeSandboxCashier 未引入');
  // 收银台：关闭键 / Esc 原有 onClose 保留；遮罩点击新增同走 doClose
  assert.equal(count(code(CASHIER), "if (e.key === 'Escape') { req.onClose && req.onClose(); closeSandboxCashier(); }"), 1, 'Esc 关闭须回调 onClose');
  assert.ok(code(CASHIER).includes('if (e.target === e.currentTarget && !busy) doClose();'), '遮罩点击关闭缺失');
  assert.ok(code(CASHIER).includes('if (req.onClose) req.onClose();\n    closeSandboxCashier();'), 'doClose 须回调 onClose');

  // B. 切换坐标 ⇒ 详盘抽屉回初始收起态；三张折叠卡 key 掺场景 ⇒ 重挂载、open 归零
  assert.ok(code(APP).includes("if (e1615SceneRef.current === liveScene) return;\n    e1615SceneRef.current = liveScene;\n    setShowDetails(false);"), '切坐标未收起「查看完整分析」抽屉');
  assert.ok(code(APP).includes("<EngineCard item={item} key={item.key + '|e1615|' + liveScene} />"), '折叠卡未随场景重挂载');

  // C. 情爱首付结账入参显式上送 scene（三场景对称）＋ /result 首挂载补写 ?scene=
  assert.ok(code(APP).includes('const s = readPurchaseScene(sessionStorage);\n    return s ? { scene: s } : {};'), '_e159BodyScene 须三场景对称挂 scene 键');
  assert.ok(code(APP).includes('React.useEffect(() => { e161SyncSceneUrl(liveScene); }, []);'), '/result 首挂载未补写 ?scene=（情爱首付回跳地址栏无 scene=romance）');
  assert.ok(code(APP).includes("return v === 'business' || v === 'friendship' || v === 'romance' ? v : null;"), 'e161SceneFromUrl 白名单须含 romance');
});

/* ═══════ 二 · 刀二／刀三：server 四章节管线 ＋ 缓存升版 ═══════ */
test('E161.5-2 刀二/三 · server 情爱四章节管线锚点：callAI 4000＋DATA LOCK＋称呼锁＋去凶锁＋缺章重试；缓存键升版且永久', () => {
  const block = between(SERVER, "if (reportType === 'compatibility') {\n      const _e1615Lang", '    // ── 普通合盘洞察(旧逻辑)──');
  assert.ok(block.length > 3000, '四章节管线块过短（抽取错位？）');
  // 缓存键：刀三升版（|e160|e1615v2）＋ 永久缓存读取（无时间下界）＋ 复读守卫
  assert.ok(block.includes('const cacheKey = `${d1 || \'\'}|${d2 || \'\'}|${lang}|${reportType}${_e1615Salt}${ROMANCE_ONCE_CACHE_VER}`;'), '缓存键须吃 ROMANCE_ONCE_CACHE_VER');
  assert.equal(LIB.ROMANCE_ONCE_CACHE_VER, '|e160|e1615v3', '缓存版本后缀须为军令 v2 形制（🔴 后继化 E162.5 刀五：温和递增 v3＝6 个月走势次月起算）');
  assert.ok(block.includes('const since = e160CacheSince(reportType, Date.now());'), '未走 e160CacheSince（永久缓存承接）');
  assert.ok(block.includes('e160CacheReadUrl(SB_URL_E1615, cacheKey, since)'), '未走 e160CacheReadUrl');
  assert.ok(block.includes('_e161Flight = e161OnceFlightJoin(cacheKey);') && block.includes('_e161Flight.done(_e1615Text);'), '前后端单飞锁未承接（E161）');
  // 真值锁：SwissEph 双盘 ＋ 出生时空 DATA LOCK ＋ 显式降级
  assert.ok(block.includes('buildCompatSynastryTruth(req.body || {}, d1, d2)'), '缺双盘相位真值');
  assert.ok(block.includes('e160BirthTruthBlock(_e1615Syn)'), '缺出生时空 DATA LOCK');
  assert.ok(block.includes("DEGRADATION NOTICE: at least one birth time is unknown"), '缺显式降级声明（禁捏造上升/宫位）');
  assert.ok(block.includes('renderSynastryBlock(_e1615Syn, _e1615Lang)'), '缺相位张量渲染');
  // Prompt：护栏＋四章节叠加层（六语标题同源）＋ 4000 tokens
  assert.ok(block.includes('const _e1615System = `${LEGAL_COMPLIANCE_GUARDRAILS}\\n\\n${buildRomanceOnceOverlay(_e1615Lang,'), 'system 须＝合规护栏＋四章节叠加层');
  assert.ok(block.includes("{ maxTokens: 4000, reportType: 'once' }"), 'maxTokens 须 4000（旧 800 只够 4 句）');
  assert.equal(count(block, "{ maxTokens: 4000, reportType: 'once' }"), 2, '首发＋重试各一次 4000');
  // 锁：称呼逐字（沿用 E156）＋ 缺章 ＋ 去凶；重试恰一次且须更优；失败即失败
  assert.ok(block.includes('nameLockViolations(t, _e1615A, _e1615B)'), '称呼逐字原样锁缺失');
  assert.ok(block.includes('romanceSectionMissing(t, _e1615Lang)'), '缺章锁缺失');
  assert.ok(block.includes('romanceForbiddenHits(t, _e1615Lang)'), '去凶锁缺失');
  assert.ok(block.includes("_e1615Issues(_e1615RetryW).length < _e1615Issues(_e1615Text).length) _e1615Text = _e1615RetryW;"), '重试稿须更优才替换');
  assert.ok(block.includes("return res.status(500).json({ error: 'AI generation failed: empty report' });"), '空文须 fail-closed');
  assert.ok(block.includes("'Prefer': 'resolution=merge-duplicates'"), '缓存写须 upsert（E159 血训）');
  assert.ok(block.includes('detectComplianceViolations(_e1615Text)'), 'E157 产出侧合规扫描缺失');
  // 第三章时间轴：真实时钟 6 个自然月
  assert.ok(block.includes("const _e1615Months = Array.from({ length: 6 }"), '未来 6 个月时间轴缺失');
  // 旧 4 句逻辑自此不可达 compatibility 档：四章节块位于其前且必 return
  const iBlock = SERVER.indexOf("if (reportType === 'compatibility') {\n      const _e1615Lang");
  const iLegacy = SERVER.indexOf('    // ── 普通合盘洞察(旧逻辑)──');
  assert.ok(iBlock > 0 && iLegacy > iBlock, '四章节块须位于旧逻辑之前');
  assert.ok(SERVER.includes('// 🔴 E161.5：情爱 compatibility 档已由上方四章节管线接管并 return'), '旧逻辑段缺 E161.5 接管注释');
  assert.ok(SERVER.includes("import { buildRomanceOnceOverlay, romanceSectionMissing, romanceForbiddenHits, romanceWash, ROMANCE_ONCE_CACHE_VER, ROMANCE_ONCE_MIN_LEN } from './lib/resonance/romanceOnceI18n.mjs';"), 'server 未引六语真源模块');
  // 商道/挚友缓存键零触碰
  assert.ok(SERVER.includes('|e160v4_${_e156Scene}_${_e156NameH(_e156A, _e156B)}'), '商道/挚友缓存键被误改');
});

test('E161.5-3 刀三 · 回拨 48h 仍命中：v2 缓存键读取无时间下界（AI 调用 0）；月/年报 24h 窗零变', () => {
  const since = build(SERVER, 'e160CacheSince');
  const readUrl = build(SERVER, 'e160CacheReadUrl');
  const NOW = new Date('2026-12-02T12:00:00Z');
  const key = `1990-01-01|1992-02-02|zh|compatibility|e158_abc${LIB.ROMANCE_ONCE_CACHE_VER}`;
  assert.equal(since('compatibility', NOW.getTime() - 48 * 3600 * 1000), null, 'compatibility 档不得带时间下界（回拨 48h 即失效）');
  const url = readUrl('https://x.supabase.co', key, since('compatibility', NOW.getTime()));
  assert.equal(/created_at=gte\./.test(url), false, 'v2 键读取仍带 created_at 下界');
  assert.ok(url.includes('&order=created_at.desc&limit=1&select=insight'), '无下界时须取最新一条');
  assert.ok(url.includes('cache_key=eq.' + encodeURIComponent(key)), 'cache_key 未 URL 编码');
  assert.equal(since('monthly', NOW.getTime()), '2026-12-01T12:00:00.000Z', '月报须维持 24h 窗');
  assert.equal(since('yearly', NOW.getTime()), '2026-12-01T12:00:00.000Z', '年报须维持 24h 窗');
});

/* ═══════ 三 · 刀四：六语章节标题字典锁死 ＋ 渲染 ═══════ */
const ORDER_DICT = {
  zh: ['灵魂共鸣与星盘底色', '情感能量与互动张力', '未来 6 个月关系走向', '专属关系校准建议'],
  en: ['Soul Resonance & Natal Chemistry', 'Emotional Flow & Relational Tension', '6-Month Relational Trajectory', 'Bespoke Calibration Insights (3 Steps)'],
  fr: ['Résonance des Âmes & Alchimie Natale', 'Flux Émotionnel & Tension Relationnelle', 'Trajectoire Relationnelle sur 6 Mois', "Clés d'Ajustement Sur Mesure (3 Pistes)"],
  es: ['Resonancia del Alma y Alquimia Natal', 'Flujo Emocional y Tensión Relacional', 'Trayectoria Relacional a 6 Meses', 'Claves de Calibración a Medida (3 Pasos)'],
  th: ['คลื่นพ้องวิญญาณและพื้นดวงเชื่อมโยง', 'กระแสพลังอารมณ์และแรงดึงดูดต่างขั้ว', 'ทิศทางความสัมพันธ์ใน 6 เดือนข้างหน้า', 'คำแนะนำปรับจูนความสัมพันธ์เฉพาะคู่ (3 ข้อ)'],
  vi: ['Cộng Hưởng Tâm Hồn & Nền Tảng Bản Mệnh', 'Dòng Chảy Cảm Xúc & Độ Giằng Co Tương Tác', 'Diễn Biến Nhân Duyên 6 Tháng Tới', 'Gợi Ý Hiệu Chỉnh Riêng Cho Hai Bạn (3 Điểm)'],
};
test('E161.5-4 刀四 · 六语章节标题逐字＝军令钦定字典；解析/缺章/去凶/叠加层行为', () => {
  for (const lg of LANGS) {
    assert.deepEqual([...LIB.romanceSectionTitles(lg)], ORDER_DICT[lg], `${lg} 章节标题漂移（禁机翻）`);
    assert.equal(LIB.ROMANCE_ONCE_SECTIONS[lg].length, 4);
    ORDER_DICT[lg].forEach((t, i) => {
      assert.equal(LIB.romanceSectionIndex(`【${t}】`, lg), i, `${lg} 标题行识别失败 #${i + 1}`);
      assert.equal(LIB.romanceSectionIndex(`【第一章 · ${t}】`, lg), i, `${lg} 序号前缀容错失败 #${i + 1}`);
      assert.equal(LIB.romanceSectionIndex(`Chapter ${i + 1} — ${t}`, lg), -1, `${lg} 无括号不得误判`);
    });
    // 单语纯净：th/vi 标题零 CJK；en/fr/es 零 CJK；zh 含 CJK
    assert.equal(CJK.test(ORDER_DICT[lg].join('')), lg === 'zh', `${lg} 标题语种串台`);
    // 叠加层：四章标题同源 ＋ 语言名 ＋ 篇幅契约
    const sys = LIB.buildRomanceOnceOverlay(lg, { nameA: 'Alex', nameB: 'Mia', named: true });
    ORDER_DICT[lg].forEach((t) => assert.ok(sys.includes(`【${t}】`), `${lg} 叠加层缺章节标题 ${t}`));
    assert.ok(sys.includes("NAME LOCK — HARD RULE:") && sys.includes("- The reader's name is the exact string: Alex") && sys.includes("- The partner's name is the exact string: Mia"), `${lg} 叠加层缺称呼锁`);
    assert.ok(/Length: .*\./.test(sys) && sys.includes('Exactly four chapters'), `${lg} 叠加层缺篇幅/章数契约`);
    assert.ok(sys.includes('Never use a harsh-auspice word'), `${lg} 叠加层缺去凶锁`);
    const sys0 = LIB.buildRomanceOnceOverlay(lg, { named: false });
    assert.equal(sys0.includes('NAME LOCK — HARD RULE:'), false, '未填称呼不得挂称呼锁');
  }
  assert.equal(LIB.romanceSectionTitles('zh-CN'), LIB.ROMANCE_ONCE_SECTIONS.zh, 'zh-CN 须归一 zh');
  assert.equal(LIB.romanceSectionTitles('xx'), LIB.ROMANCE_ONCE_SECTIONS.zh, '白名单外语种须回落 zh');
  // 缺章
  const zh = ORDER_DICT.zh;
  const full = [0, 1, 2, 3].map((i) => `【${zh[i]}】\n\n正文${i}。`).join('\n\n');
  assert.deepEqual(LIB.romanceSectionMissing(full, 'zh'), []);
  const partial = `【${zh[0]}】\n\n甲。\n\n【${zh[2]}】\n\n丙。`;
  assert.deepEqual(LIB.romanceSectionMissing(partial, 'zh'), [1, 3]);
  // 去凶：侦测 ＋ 确定性整句剔除（幂等）＋ 零命中逐字节不变
  assert.deepEqual(LIB.romanceForbiddenHits('此卦大凶。', 'zh'), ['凶']);
  assert.deepEqual(LIB.romanceForbiddenHits('注定会分开。', 'zh'), ['注定会']);
  assert.deepEqual(LIB.romanceForbiddenHits('You are doomed.', 'en'), ['doomed']);
  assert.deepEqual(LIB.romanceForbiddenHits('Une année funeste.', 'fr'), ['funeste']);
  assert.deepEqual(LIB.romanceForbiddenHits('Una relación maldita.', 'es'), ['maldita']);
  assert.deepEqual(LIB.romanceForbiddenHits('ความสัมพันธ์ถูกแช่ง', 'th'), ['แช่ง']);
  assert.deepEqual(LIB.romanceForbiddenHits('Mối quan hệ bị nguyền rủa.', 'vi'), ['bị nguyền rủa']);
  const clean = `【${zh[1]}】\n\n彼此回应温柔。节奏合拍。`;
  assert.equal(LIB.romanceWash(clean, 'zh'), clean, '零命中须逐字节不变');
  const dirty = `【${zh[1]}】\n\n此卦大凶。但仍有转机。注定会好。`;
  const washed = LIB.romanceWash(dirty, 'zh');
  assert.equal(washed, `【${zh[1]}】\n\n但仍有转机。`);
  assert.deepEqual(LIB.romanceForbiddenHits(washed, 'zh'), []);
  assert.equal(LIB.romanceWash(washed, 'zh'), washed, '清洗须幂等');
  // 前端渲染：章节标题行 ⇒ h4.ks-romance-sec（testid e1615-romance-sec-N）；其余分级排版逐字保留
  assert.ok(code(APP).includes("const _e1615Head = romanceSectionIndex(trimmed, lang);"), '前端未按字典识别章节标题行');
  assert.ok(code(APP).includes("<h4 className=\"ks-romance-sec\" data-testid={'e1615-romance-sec-' + (_e1615Sec + 1)}>") && code(APP).includes("const _e1615Sec = _e1615Head >= 0 ? _e1615Head : (_e1615Lines.length > 1 ? romanceSectionIndex(_e1615Lines[0], lang) : -1);"), '章节标题渲染缺失（含标题后单换行容错）');
  assert.ok(code(APP).includes("import { romanceSectionIndex } from '../../lib/resonance/romanceOnceI18n.mjs';"), '前端未引六语真源（server/web 同源）');
  assert.ok(code(APP).includes("if (/^【.+】$/.test(trimmed) || /^【/.test(trimmed)) {"), 'E84 金句分级排版须保留');
  assert.ok(CSS.includes('.ks-romance-sec {') && CSS.includes('overflow-wrap: anywhere;'), '章节标题样式/防溢出缺失');
  assert.ok(CSS.includes('html[lang="th"] .insight-result, html[lang="th"] .insight-result * { line-height: 1.55; overflow-wrap: anywhere; }'), '泰语深报 overflow-wrap:anywhere / line-height:1.55 缺失');
  assert.ok(existsSync(resolve(REPO, 'lib/resonance/romanceOnceI18n.d.mts')), 'tsc 消费面 .d.mts 缺失');
});

/* ═══════ 四 · 闸门接线 ═══════ */
test('E161.5-5 闸门接线：test:astro 含本闸门（128 段）＋入编位（e161 后、e40 前）＋真页验收脚本在场', () => {
  const segs = PKG.split('"test:astro":')[1].split('"test:')[0].split('&&').map((s) => s.trim()).filter(Boolean);
  assert.equal(segs.length, 134, `军规链段数须为 128（E161.5 入编后 127→128；实为 ${segs.length}）`);   // 🔴 后继化（E162.5 入编）：129→130   // 🔴 后继化（E163 入编）：130→131   // 🔴 后继化（E163.5 入编）：131→132   // 🔴 后继化（E164 入编）：132→133   // 🔴 后继化（E165 入编，主公军令 2026-12-08）：全链 133→134（e165 居 audit-e164 后、audit-e40 前）
  const i = segs.findIndex((s) => s.includes('audit-e1615-'));
  assert.ok(i > 0, '本闸门未入编');
  assert.ok(segs[i - 1].includes('audit-e161-'), '本闸门须插在 e161 之后');
  assert.ok(segs[i + 1].includes('audit-e162-') && segs[i + 2].includes('audit-e1625-') && segs[i + 3].includes('audit-e163-') && segs[i + 4].includes('audit-e1635-') && segs[i + 5].includes('audit-e164-') && segs[i + 6].includes('audit-e165-') && segs[i + 7].includes('audit-e40-'), '本闸门须居 e162 之前、e40 之前（🔴 后继化 E162 入编：e162 紧随其后；🔴 后继化 E163 入编：e1625 后为 e163 再 e40；🔴 后继化 E163.5 入编：e163 后为 e1635 再 e40）');   // 🔴 后继化（E162.5 入编）：e1625 入编后 e40 顺移至 i+3
  assert.equal(segs[i].includes('audit-e1615-romance-deep-report.test.mjs'), true);
  assert.ok(read('scripts/e1615-verify.mjs').includes('E161.5'), '真页验收脚本缺失');
});
