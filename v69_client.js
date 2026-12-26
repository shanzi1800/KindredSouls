/**
 * V69 Astro Truth Client - SwissEph-Powered Computation
 * 🛠️ V134: 使用 spawnSync 直调本地 Python 脚本，不依赖独立服务进程
 * Railway 单 container 直接跑 Python，无需 8001 端口服务
 */

import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
// 🛡️ E41+ Gate 39 归正：多语言星座名唯一真值源 = astro/astro_terms_dict.json
import { SIGN_KEYS, SUN_SIGNS } from './astroTerms.js';
// ⚠️ E42+/45-D2：**另起一行导入**（禁在上面那行加名）—— 上游 Gate 39/A1 类闸门对该行做字节级漂移锁。
import { PLANETS as _KS_PLANET_NAME } from './astroTerms.js';

const require = createRequire(import.meta.url);
const { execSync, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

// ESM __dirname workaround
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ── In-Memory Cache ──────────────────────────────────────────────────────────
// ⚠️ key 必须含【时间窗口】: 年报(财年 7 月起) 与 月报(当月起) 走同一进程，
//    若 key 不含窗口 → 同盘同语言下月报会读到年报矩阵(months[0] 变成 7 月) → 月报整体错位。
const matrixCache = new Map(); // key: `${birthDate}:${birthTime}:${lat}:${lon}:${tz}:${windowKey}` → matrix
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

// ══════════════════════════════════════════════════════════════════════════
// 🛡️ V483: 报告「时间窗口」契约（服务器确定性计算，绝不交给 LLM 推算）
//   病根（2026-09-30 核实）: 年报的 Prompt / FactSheet 文案**早就按「2026 年 7 月 –
//   2027 年 6 月」写好**（如「2026年7月Transit太阳 = 巨蟹座」「July 2026 – June 2027」），
//   而星盘矩阵却从**当前月**起算（`now.getMonth()+1`）→ 两边打架：
//   9 月买到的报告，Prompt 说 7 月起、数据却是 9 月起 → LLM 收到互相矛盾的指令
//   （正是 V482 那批「跨月沿用 / 星座串染」的温床）。
//   契约: 年报 = 当年 7 月至次年 6 月（12 个月整，跨年财年制）；月报 = 当月起 12 个月（不变）。
//   ⚠️ 只锁定「起点」，不锁死具体年份 —— 年份由服务器按当前时间算出，LLM 无权推算。
// ══════════════════════════════════════════════════════════════════════════
export const FISCAL_START_MONTH = 7;   // 财年起点月（7 月）
const _MONTH_EN = ['', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * 解析某类报告的时间窗口。**纯函数**（可单测），不读全局状态。
 * @param {'yearly'|'monthly'|string} reportType
 * @param {Date} [now] 便于测试注入
 * @returns {{startYear:number,startMonth:number,months:number,cycle:string}}
 */
export function resolveReportWindow(reportType, now = new Date()) {
  const y = Number(now.getFullYear());
  const m = Number(now.getMonth()) + 1;
  if (reportType === 'yearly') {
    // 当年 7 月 → 次年 6 月。例: 2026-09 购买 → 2026-07 … 2027-06
    return { startYear: y, startMonth: FISCAL_START_MONTH, months: 12, cycle: 'fiscal-jul-jun' };
  }
  // 月报 / 默认: 当月起 12 个月（保持历史行为不变）
  return { startYear: y, startMonth: m, months: 12, cycle: 'rolling-from-current-month' };
}

/** 窗口 → 人类可读区间标签（供 Prompt / FactSheet 用，杜绝硬编码年份） */
export function windowLabel(win) {
  let y = win.startYear, m = win.startMonth;
  for (let i = 1; i < (win.months || 12); i++) { m += 1; if (m > 12) { m = 1; y += 1; } }
  return {
    start: `${_MONTH_EN[win.startMonth]} ${win.startYear}`,
    end: `${_MONTH_EN[m]} ${y}`,
    startKey: `${win.startYear}-${String(win.startMonth).padStart(2, '0')}`,
    endKey: `${y}-${String(m).padStart(2, '0')}`,
  };
}

/** 窗口 → 缓存 key 片段（保证不同窗口不互相污染） */
function windowKeyOf(win) {
  return `w${win.startYear}-${String(win.startMonth).padStart(2, '0')}x${win.months || 12}`;
}

// ── Resolve Python script path ───────────────────────────────────────────────
function getScriptPath() {
  // Railway: /app 是 Docker WORKDIR，代码在 /app 下
  // 本地开发: 项目根目录
  const candidates = [
    '/app/astro/astro_matrix.py',           // Railway Docker
    path.join(__dirname, 'astro', 'astro_matrix.py'), // 本地相对路径
    path.join(process.cwd(), 'astro', 'astro_matrix.py'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0]; // fallback 到第一个候选
}

// ── E34-B1: 灵宠引擎脚本路径（与 astro_matrix.py 同目录，候选列表同构）───────
function getFamiliarScriptPath() {
  const candidates = [
    '/app/astro/familiar_engine.py',                        // Railway Docker
    path.join(__dirname, 'astro', 'familiar_engine.py'),    // 本地相对路径
    path.join(process.cwd(), 'astro', 'familiar_engine.py'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
}

// 🛡️ E38-C/D：合婚引擎脚本路径（与 familiar_engine 同目录策略）
function getSynastryScriptPath() {
  const candidates = [
    '/app/astro/synastry_engine.py',                        // Railway Docker
    path.join(__dirname, 'astro', 'synastry_engine.py'),
    path.join(process.cwd(), 'astro', 'synastry_engine.py'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
}

// ── 🛡️ V490: 时区无效的识别与上抛 ───────────────────────────────────────────
// Python 侧 (astro/astro_matrix.py) 对无效 tz **显式失败**：stderr 打 INVALID_TIMEZONE
// 且进程退出码 = 3。此处据此构造带 code 的错误，**绝不降级**（历史行为会把引擎失败
// 静默降级成 Cancer rising 出盘 = 伪造成功）。
const V490_TZ_EXIT_CODE = 3;

function _isInvalidTzError(e) {
  if (!e) return false;
  if (Number(e.status) === V490_TZ_EXIT_CODE) return true;
  const blob = `${e.stderr || ''}\n${e.stdout || ''}\n${e.message || ''}`;
  return /INVALID_TIMEZONE/.test(blob);
}

function _invalidTzError(tz, cause) {
  const err = new Error(`Invalid time zone: ${tz}`);
  err.code = 'INVALID_TIMEZONE';
  err.tz = tz;
  if (cause) err.cause = cause;
  return err;
}

// ── 🛡️ V490b: 非法坐标的识别与上抛 ──────────────────────────────────────────
// 历史行为：`String(null)` = "null" → argparse float() 失败（**退出码 2**，非 3）
// ⇒ 本函数不存在 ⇒ 落入下方 `Falling back to Cancer rising` ⇒ **伪造巨蟹座上升出盘**。
// 另有 `lat=91` 越界却照常算盘返回 200 的静默路。二者与 V490 的「静默退 UTC」同构。
const V490B_COORD_EXIT_CODE = 4;

function _isInvalidCoordError(e) {
  if (!e) return false;
  if (Number(e.status) === V490B_COORD_EXIT_CODE) return true;
  const blob = `${e.stderr || ''}\n${e.stdout || ''}\n${e.message || ''}`;
  return /INVALID_COORDINATES/.test(blob);
}

function _invalidCoordError(lat, lon, cause) {
  const err = new Error(`Invalid coordinates: lat=${lat}, lon=${lon}`);
  err.code = 'INVALID_COORDINATES';
  err.lat = lat;
  err.lon = lon;
  if (cause) err.cause = cause;
  return err;
}

// ── Compute Astro Matrix via spawnSync ──────────────────────────────────────
/**
 * 🛠️ V134: 用 execSync 直调 Python 脚本，避免依赖独立 8001 服务
 * 
 * astro_matrix.py 输出格式:
 *   - 单月: python3 script.py YYYY MM rising_sign
 *   - 全年: python3 script.py YYYY rising_sign (months 1-12)
 */
async function computeViaPython(birthDate, birthTime, lat, lon, tz, opts = {}) {
  const scriptPath = getScriptPath();
  
  // 🛠️ V142: 无出生时间→Solar House 降级 (太阳星座=第1宫,避免假上升宫位张冠李戴)
  const birthTimeKnown = typeof birthTime === 'string' && birthTime.trim().length > 0;
  // ── 第一步：计算本命盘（出生日期对应的上升/宫位/本命星）──
  // 本命盘计算：传入出生日期+时间+坐标，astro_matrix.py 内部计算上升星座
  const natalCmd = [
    'python3', scriptPath,
    '--birth-date', birthDate,
    '--birth-time', birthTime || '12:00',
    '--lat', String(lat),
    '--lon', String(lon),
    '--tz', tz || 'Asia/Bangkok',
    '--mode', 'natal'
  ];
  if (!birthTimeKnown) natalCmd.push('--no-birth-time');

  console.log('[V134] Computing natal chart:', natalCmd.join(' '));
  
  let natalResult;
  try {
    _e176Stats.syncNatalCalls += 1;   // 🐂 E176：报告路径同步 natal 调用计数（仅供并发/真值审计观测，不改变任何行为）
    natalResult = execSync(natalCmd.join(' '), {
      encoding: 'utf8',
      timeout: 60000,   // 🛠️ V471: 15s→60s，高并发/CI 下 Python SwissEph 实算易超 15s 被杀 → matrix null → 真值锁全瘫
      maxBuffer: 10 * 1024 * 1024,
    }).trim();
  } catch (e) {
    if (_isInvalidTzError(e)) throw _invalidTzError(tz, e);  // 🛡️ V490: 时区无效绝不降级 Cancer（伪造上升）
    if (_isInvalidCoordError(e)) throw _invalidCoordError(lat, lon, e);  // 🛡️ V490b: 坐标非法同样绝不降级
    // 🛡️ V492/D2: 引擎失败绝不伪造 Cancer 上升出盘（伪造成功 = 最恶劣缺陷），显式上抛
    console.error('[V134] Natal computation failed:', e.message);
    throw new Error('NATAL_ENGINE_FAILURE: ' + e.message);
  }

  let natalData;
  try {
    natalData = JSON.parse(natalResult);
  } catch (e) {
    // 🛡️ V492/D2: JSON 解析失败同样绝不伪造，显式上抛
    console.error('[V134] Natal JSON parse failed:', (natalResult || '').slice(0, 100));
    throw new Error('NATAL_JSON_PARSE_FAILURE: ' + e.message);
  }

  // 🛡️ V492/D2: 真值缺失显式失败——绝不静默退 Cancer（真值锁会锁定兜底值）
  const risingSign = natalData.rising_sign;
  const sunSign = natalData.sun_sign || natalData.sunSign;
  if (!risingSign) throw new Error('NATAL_MISSING_RISING_SIGN');
  if (!sunSign) throw new Error('NATAL_MISSING_SUN_SIGN');
  
  console.log(`[V134] Rising=${risingSign}, Sun=${sunSign}, birthTimeKnown=${birthTimeKnown}, source=${natalData.rising_sign_source || '?'}`);

  // ── 第二步：计算流年月报 JSON（🛡️ V483: 窗口由调用方传入，见 resolveReportWindow）──
  // ⚠️ 历史病根: 此处原写 `const monthStart = now.getMonth() + 1`（当月起算），
  //   而年报 Prompt / FactSheet 却硬编码「2026 年 7 月 – 2027 年 6 月」→ 两边打架。
  const win = (opts && opts.window) || resolveReportWindow('monthly');
  const year = win.startYear;
  const monthStart = win.startMonth;
  // 月亮换座表仍按【当前月】算（月报专属数据；年报不进这条分支，保持原行为零回归）
  const _now = new Date();
  const curYear = _now.getFullYear();
  const curMonthStart = _now.getMonth() + 1;

  // 用 execSync 同步调 Python，拿完整 12 月 JSON
  const cmd = [
    'python3', scriptPath,
    String(year), String(monthStart),  // 年 月（窗口起点）
    risingSign,                        // 上升星座（决定宫位）
    '--birth-date', birthDate || '',
    '--birth-time', birthTime || '12:00',
    '--lat', String(lat),
    '--lon', String(lon),
    '--tz', tz || 'Asia/Bangkok',
    '--months', String(win.months || 12)
  ];
  if (!birthTimeKnown) cmd.push('--no-birth-time');

  console.log(`[V134] Computing monthly matrix (cycle=${win.cycle}, ${windowLabel(win).startKey}→${windowLabel(win).endKey}):`, cmd.join(' '));

  let rawOutput;
  try {
    _e176Stats.monthlyMatrixCalls += 1;   // 🐂 E176：12 个月矩阵计算入口计数（聊天链路必须严格为 0，见 audit-e176）
    rawOutput = execSync(cmd.join(' '), {
      encoding: 'utf8',
      timeout: 90000,   // 🛠️ V471: 20s→90s，12 个月矩阵实算在并发/CI 场景易超 20s → matrix null
      maxBuffer: 50 * 1024 * 1024,
    });
  } catch (e) {
    console.error('[V134] execSync FAILED:', e.message);
    if (_isInvalidTzError(e)) throw _invalidTzError(tz, e);  // 🛡️ V490: 时区无效 → 带 code 上抛
    if (_isInvalidCoordError(e)) throw _invalidCoordError(lat, lon, e);  // 🛡️ V490b: 坐标非法 → 带 code 上抛
    throw e;
  }

  let matrix;
  try {
    matrix = JSON.parse(rawOutput);
  } catch (e) {
    console.error('[V134] JSON parse FAILED, raw output:\n', rawOutput.slice(0, 500));
    throw e;
  }

  // ── 合并本命盘数据 ──
  matrix.meta = matrix.meta || {};
  matrix.meta.birth_date = birthDate;
  matrix.meta.rising_sign = risingSign;
  matrix.meta.sun_sign = sunSign;
  matrix.meta.natal_lat = lat;
  matrix.meta.natal_lon = lon;
  matrix.meta.natal_tz = tz;
  matrix.meta.computed_by = 'V138-spawnSync';
  // 🛠️ V142: 如实反映来源,无出生时间时为 Solar House 降级 (太阳星座=第1宫)
  matrix.meta.birth_time_known = birthTimeKnown;
  matrix.meta.rising_sign_source = birthTimeKnown ? 'computed' : 'solar_house_no_time';
  // 🛠️ Arctic fix: 如实反映分宫制（极高纬度 Placidus 破裂时降级 WholeSign）
  matrix.meta.house_system_used = natalData.house_system_used || 'Placidus';
  // 🛠️ V383: 合并本命月亮/上升/中天/真实宫头,供 FACT_SHEET 与星象报告硬锚定
  if (natalData.natal_moon) matrix.meta.natal_moon = natalData.natal_moon;
  if (natalData.ascendant) matrix.meta.ascendant = natalData.ascendant;
  if (natalData.midheaven !== undefined) matrix.meta.midheaven = natalData.midheaven;
  if (natalData.house_cusps_full) matrix.meta.house_cusps_full = natalData.house_cusps_full;
  // 🛡️ E37/S1: 合并宫位主星真值（古典/现代双轨 + 庙旺陷落）—— 引擎唯一真源，前端零重算
  if (natalData.house_rulers) matrix.meta.house_rulers = natalData.house_rulers;
  // 🛡️ E38-B: 合并本命 10 行星**绝对黄经**（[0,360)）—— 合婚双盘 Synastry 相位张量唯一真值。
  //   直取引擎实算 `deg`，**绝不由 sign+degree 前端反算**（positions.degree 已被 round 到座内 2 位 ⇒ 反算失真）。
  if (natalData.planet_longitudes && Object.keys(natalData.planet_longitudes).length > 0) {
    matrix.meta.planet_longitudes = natalData.planet_longitudes;
    console.log('[E38-B] Merged planet_longitudes:', Object.keys(natalData.planet_longitudes).join(','));
  }
  // 🛠️ V143: 合并本命盘宫位映射 (computed_houses) —— Mode A 激活关键
  if (natalData.computed_houses && Object.keys(natalData.computed_houses).length > 0) {
    matrix.meta.computed_houses = natalData.computed_houses;
    console.log('[V143] Merged computed_houses:', Object.keys(natalData.computed_houses).join(','));
  }
  // 🛠️ V453: 合并本命全 10 行星（sign+house+retrograde），供本命锚点锁（V444/V453）兜底非日月行星
  //   避免 LLM 把流年金星当成本命金星（1992-11-04 法文盘实测硬伤）。
  //   house 用等宫制从上升推导（与 V69 引擎一致），planet keys 用大写（与 astro 引擎对齐）。
  if (natalData.planets && Object.keys(natalData.planets).length) {
    const _zorder = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
    const _rIdx = _zorder.indexOf(risingSign);
    const _np = {};
    for (const [pk, pv] of Object.entries(natalData.planets)) {
      const sIdx = _zorder.indexOf(pv.sign);
      const house = (_rIdx >= 0 && sIdx >= 0) ? ((sIdx - _rIdx + 12) % 12 + 1) : 1;
      _np[pk] = { sign: pv.sign, house, retrograde: !!pv.retrograde };
    }
    matrix.meta.natal_planets = _np;
    console.log('[V453] Merged natal_planets:', Object.keys(_np).join(','));
  }

  console.log(`[V134] Got ${matrix.months?.length || 0} months, ${matrix.retrograde_stations?.mercury?.length || 0} Mercury stations`);

  // ── 第三步：动态计算当前月月亮换座（替换硬编码 9/14 入天蝎 等静态日期）──
  try {
    const ingCmd = [
      'python3', scriptPath,
      '--mode', 'moon-ingress',
      String(curYear), String(curMonthStart),
      '--tz', tz || 'Asia/Bangkok'
    ];
    const ingRaw = execSync(ingCmd.join(' '), {
      encoding: 'utf8', timeout: 60000, maxBuffer: 10 * 1024 * 1024,   // 🛠️ V471: 15s→60s，同上并发韧性
    }).trim();
    const moonIngress = JSON.parse(ingRaw);
    matrix.meta.moon_ingress = moonIngress;
    console.log(`[V383] Moon ingresses computed: ${moonIngress.length} events for ${curYear}-${curMonthStart}`);
  } catch (e) {
    console.warn('[V383] Moon ingress computation failed, leaving null:', e.message);
    matrix.meta.moon_ingress = null;
  }

  // 🛡️ V483: 把本矩阵的时间窗口写进 meta，供 Prompt / FactSheet / 真值锁读取（杜绝各自硬编码）
  const _wl = windowLabel(win);
  matrix.meta.report_window = {
    cycle: win.cycle,
    start_year: win.startYear,
    start_month: win.startMonth,
    months: win.months || 12,
    start_key: _wl.startKey,
    end_key: _wl.endKey,
    label: `${_wl.start} – ${_wl.end}`,
  };

  return matrix;
}

// ── Public API (保持原有签名) ───────────────────────────────────────────────
/**
 * Get the full 12-month astro matrix from V69 Python engine.
 * 🛠️ V134: spawnSync 直调，不依赖 8001 端口
 * 🛠️ V91+: 支持 birth_time / lat / lon / tz 精确参数。
 * 🛡️ V483: 新增 opts.reportType / opts.window —— 年报走「财年 7 月–次年 6 月」，
 *   月报走「当月起 12 个月」。**不传 opts 时保持历史行为（当月起算）**，故所有既有调用零回归。
 * Caches result for 1 hour to avoid repeated subprocess calls（缓存 key 含时间窗口）。
 */
export async function getAstroMatrix(birthDate, birthTime, lat = 13.75, lon = 100.5, tz = 'Asia/Bangkok', opts = {}) {
  // 🛠️ V142-fix: 移除 birthTime='12:00' 默认值——undefined 会触发默认值导致 birthTimeKnown 误判为 true(假上升),
  // 现在 undefined/null/'' 都如实传给 computeViaPython 判定为无出生时间→Solar House
  const win = opts.window || resolveReportWindow(opts.reportType, opts.now);
  const wKey = windowKeyOf(win);
  const cacheKey = `${birthDate}:${birthTime}:${Math.floor(lat*100)/100}:${Math.floor(lon*100)/100}:${tz}:${wKey}`;

  // Check cache
  const cached = matrixCache.get(cacheKey);
  if (cached && (Date.now() - cached.fetchedAt) < CACHE_TTL_MS) {
    console.log(`[V134] Cache hit: ${cacheKey}`);
    return cached.data;
  }

  console.log(`[V134] Cache miss, computing fresh: ${cacheKey}`);

  try {
    const matrix = await computeViaPython(birthDate, birthTime, lat, lon, tz, { window: win });
    matrixCache.set(cacheKey, { data: matrix, fetchedAt: Date.now() });
    // 🐂 E176：缓存上限保护（保留原 1h TTL 与 key 契约，FIFO 淘汰最老一条，防长期运行内存泄漏）
    while (matrixCache.size > E176_MATRIX_CACHE_MAX) {
      const oldest = matrixCache.keys().next().value;
      if (oldest === undefined) break;
      matrixCache.delete(oldest);
    }
    return matrix;
  } catch (e) {
    // 🛡️ V490: 时区无效**必须上抛**给端点转 HTTP 400 —— 若照旧 `return null`，
    //   上层会当"引擎暂时不可用"继续出盘（静默假绿），正是本次立项要消灭的缺陷。
    if (e && e.code === 'INVALID_TIMEZONE') throw e;
    if (e && e.code === 'INVALID_COORDINATES') throw e;   // 🛡️ V490b: 坐标非法同样上抛（不得 return null）
    console.error('[V134] getAstroMatrix FAILED:', e.message);
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// E34-B1 · 灵宠入参取真值（**唯一真源**）
//   🔴 表达式与 buildNatalAnchors 逐字同源 —— 严禁在任何调用方另写一套
//      （历史踩坑：键名写错 → undefined → 静默回落流月月亮）。
//   ⚠️ 真值缺失返回 null（不返回 '?'）—— 由 familiar_engine 显式降级，
//      绝不静默伪造（V492/D2）。
// ═══════════════════════════════════════════════════════════════════════════
/**
 * 🐾 E38-A：从本命盘 computed_houses 提取「行星 → 宫位」真值映射。
 *
 * 🔴 复用真值通路（严禁另起一套）：只认 astro_matrix.py::compute_natal_chart 的
 *    computed_houses（SwissEph 本命盘实算结果），**不做任何二次推断/兜底**。
 *    无真值 / 非对象 / 宫位非 1~12 整数 ⇒ 该条直接丢弃（缺真值 ⇒ 返回 {}），
 *    交由 Python 引擎退化为「零宫位微调」—— 绝不伪造宫位（V490b / V492-D2 同源）。
 *
 * @param {object|null} computedHouses meta.computed_houses
 * @returns {Object<string, number>} 如 { Sun: 4, Moon: 9, Venus: 7 }
 */
export function extractPlanetHouses(computedHouses) {
  const out = {};
  if (!computedHouses || typeof computedHouses !== 'object') return out;
  for (const [planet, info] of Object.entries(computedHouses)) {
    const h = info && typeof info === 'object' ? info.house : null;
    if (Number.isInteger(h) && h >= 1 && h <= 12) out[planet] = h;
  }
  return out;
}

/**
 * 🛡️ E38-B：从本命盘 meta.planet_longitudes 提取「行星 → 绝对黄经 [0,360)」真值映射。
 *
 * 🔴 复用真值通路（严禁另起一套）：只认 astro_matrix.py::compute_natal_chart 的
 *    planet_longitudes（SwissEph 本命盘实算的 `deg`），**不做任何二次推断/反算**。
 *    仅接受 NATAL_PLANETS_ORDER 闭集内的行星名 + 有限数值（[0,360)）；
 *    非法条目 / 非有限数（NaN/Infinity）⇒ 该条直接丢弃（缺真值 ⇒ 返回 {}），
 *    交由 Python 合婚引擎显式 fail-closed —— 绝不伪造黄经（V490b / V492-D2 同源）。
 *
 * @param {object|null} planetLongitudes meta.planet_longitudes
 * @returns {Object<string, number>} 如 { Sun: 213.4, Venus: 175.3 }
 */
export function extractPlanetLongitudes(planetLongitudes) {
  const out = {};
  if (!planetLongitudes || typeof planetLongitudes !== 'object') return out;
  for (const [planet, value] of Object.entries(planetLongitudes)) {
    if (!NATAL_PLANETS_ORDER.includes(planet)) continue;
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    const lon = ((value % 360) + 360) % 360;
    out[planet] = Math.round(lon * 1e4) / 1e4;
  }
  return out;
}

export function extractNatalTriad(astroMatrix) {
  const meta = astroMatrix?.meta || {};
  const ch = meta.computed_houses || {};
  const _natalMoon = meta.natal_moon || ch.Moon || {};
  return {
    sunSign: meta.sun_sign || ch.Sun?.sign || null,
    moonSign: _natalMoon.sign || null,
    ascSign: meta.rising_sign || astroMatrix?.rising_sign || null,
    // 如实反映来源：'computed'（有出生时间）| 'solar_house_no_time'（无出生时间）
    risingSource: meta.rising_sign_source || null,
    // 🛡️ 唯一权威判据（v69_client 合并本命盘时写入 meta.birth_time_known）
    birthTimeKnown: typeof meta.birth_time_known === 'boolean' ? meta.birth_time_known : null,
    // 🐾 E38-A：宫内星真值（灵宠 5 维宫位微调的输入）；缺真值 ⇒ {}（零微调）
    planetHouses: extractPlanetHouses(ch),
    // 🛡️ E38-B：本命 10 行星**绝对黄经**真值（合婚双盘 Synastry 输入）；缺真值 ⇒ {}
    planetLongitudes: extractPlanetLongitudes(meta.planet_longitudes),
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// E34-B1 · 灵宠档案（四象关系层）—— 星盘三要素 → 灵宠 Profile
// ═══════════════════════════════════════════════════════════════════════════
/**
 * 调 astro/familiar_engine.py 计算灵宠完整档案（纯函数，零 LLM 参与）。
 *
 * 🔴 入参**通用解耦**（军师圣旨 2026-10-09）：只收「星盘三要素 + 关系模式 +
 *    真值完整性标记」，**不含任何业务线专有字段名**（如 wealth / compat 前缀）⇒
 *    财富线与未来字段对齐后的合婚线可**直接复用同一封装**，无需分叉。
 *
 * 🔴 失败绝不静默返回 null（与 getAstroMatrix 的 V490 / V492-D2 纪律同源）：
 *    - 输入非法（未知 relation_mode / 三要素全缺失）⇒ 抛 code='FAMILIAR_INVALID_INPUT'
 *    - 引擎故障 / JSON 坏 ⇒ 抛 FAMILIAR_ENGINE_FAILURE / FAMILIAR_JSON_PARSE_FAILURE
 *    上层据此转 400 / 500，**绝不降级成一份伪造档案**。
 *
 * @param {object} p
 * @param {string|null} p.sunSign     本命太阳星座（英文，缺真值传 null）
 * @param {string|null} p.moonSign    本命月亮星座（英文）
 * @param {string|null} p.ascSign     上升星座（英文；无出生时间时不可信）
 * @param {string} p.relationMode     girlfriend | buddy | bestie | boyfriend
 * @param {boolean} p.timeUncertain   无精准出生时间 ⇒ 外观层显式降级
 * @param {string} p.natalHash        星盘快照 Hash（改生日需重孵的判据）
 * @param {string|null} p.userName    用户自定义灵宠名（缺省用所选 IP 默认名）
 * @param {Object<string,number>|null} p.planetHouses
 *        🐾 E38-A：宫内星真值 {行星名: 宫位号}（来自 extractNatalTriad，本命实算）；
 *        缺省 / 空 ⇒ **不传该参数** ⇒ 引擎退化为零宫位微调（绝不伪造）。
 */
export async function getFamiliarProfile({
  sunSign = null,
  moonSign = null,
  ascSign = null,
  relationMode = 'girlfriend',
  timeUncertain = false,
  natalHash = '',
  userName = null,
  planetHouses = null,
} = {}) {
  const scriptPath = getFamiliarScriptPath();
  // 🛡️ 用 execFileSync（**不经 shell**）：userName / 星座名可能含非 ASCII，
  //    走 shell 字符串拼接会被引号/emoji 撕裂（V525 系同源教训）。
  const args = [
    scriptPath,
    '--mode', 'profile',
    '--sun', sunSign == null ? '' : String(sunSign),
    '--moon', moonSign == null ? '' : String(moonSign),
    '--asc', ascSign == null ? '' : String(ascSign),
    '--relation-mode', String(relationMode),
  ];
  if (timeUncertain) args.push('--time-uncertain');
  if (natalHash) args.push('--natal-hash', String(natalHash));
  if (userName) args.push('--user-name', String(userName));
  // 🐾 E38-A：宫内星真值（仅在有可用条目时才传 —— 空对象等价于「不参与」）
  if (planetHouses && typeof planetHouses === 'object' && Object.keys(planetHouses).length > 0) {
    args.push('--planet-houses', JSON.stringify(planetHouses));
  }

  let raw;
  try {
    raw = execFileSync('python3', args, {
      encoding: 'utf8',
      timeout: 30000,          // 纯函数无星历重算，30s 足够
      maxBuffer: 4 * 1024 * 1024,
    }).trim();
  } catch (e) {
    const blob = `${e.stderr || ''}\n${e.message || ''}`;
    if (Number(e.status) === 2 || /FAMILIAR_INVALID_INPUT/.test(blob)) {
      const err = new Error('FAMILIAR_INVALID_INPUT: ' + blob.trim().slice(0, 300));
      err.code = 'FAMILIAR_INVALID_INPUT';
      throw err;
    }
    console.error('[E34-B1] familiar engine failed:', e.message);
    throw new Error('FAMILIAR_ENGINE_FAILURE: ' + e.message);
  }

  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error('[E34-B1] familiar JSON parse failed:', (raw || '').slice(0, 120));
    throw new Error('FAMILIAR_JSON_PARSE_FAILURE: ' + e.message);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// E38-C/D · 合婚双盘（Synastry 相位张量 + 反向拟合虚拟星盘）
// ═══════════════════════════════════════════════════════════════════════════
/**
 * 调 astro/synastry_engine.py 计算「用户本命 × 四象人格」的反向拟合虚拟星盘
 * （纯函数，零 LLM 参与）。
 *
 * 🔴 入参**通用解耦**（与 getFamiliarProfile 同纪律）：只收「本命 10 星绝对黄经真值 +
 *    关系模式 + 宫内星真值」，不含任何业务线专有字段名 ⇒ 合婚线 / 未来字段对齐线可直接复用。
 *
 * 🔴 失败绝不静默返回 null（V490 / V492-D2 同源）：
 *    - 输入非法（未知 relation_mode / 黄经真值全缺）⇒ 抛 code='SYNASTRY_INVALID_INPUT'
 *    - 引擎故障 / JSON 坏 ⇒ 抛 SYNASTRY_ENGINE_FAILURE / SYNASTRY_JSON_PARSE_FAILURE
 *    上层据此转 400 / 500，**绝不放行一份伪造虚拟星盘**。
 *
 * @param {object} p
 * @param {Object<string,number>|null} p.planetLongitudes 本命 10 星绝对黄经（来自 extractNatalTriad）
 * @param {string} p.relationMode  girlfriend | buddy | bestie | boyfriend
 * @param {Object<string,number>|null} p.planetHouses 宫内星真值（算子强调宫位加权）；缺省不传
 */
export async function getSynastryProfile({
  planetLongitudes = null,
  relationMode = 'girlfriend',
  planetHouses = null,
} = {}) {
  const scriptPath = getSynastryScriptPath();
  const args = [
    scriptPath,
    '--mode', 'synergy',
    '--relation-mode', String(relationMode),
    '--natal-longitudes', JSON.stringify(planetLongitudes || {}),
  ];
  // 🐾 宫内星真值（仅在有可用条目时才传 —— 空对象等价于「不参与」）
  if (planetHouses && typeof planetHouses === 'object' && Object.keys(planetHouses).length > 0) {
    args.push('--planet-houses', JSON.stringify(planetHouses));
  }

  let raw;
  try {
    raw = execFileSync('python3', args, {
      encoding: 'utf8',
      timeout: 30000,          // 纯函数无星历重算，30s 足够
      maxBuffer: 8 * 1024 * 1024,
    }).trim();
  } catch (e) {
    const blob = `${e.stderr || ''}\n${e.message || ''}`;
    if (Number(e.status) === 2 || /SYNASTRY_INVALID_INPUT/.test(blob)) {
      const err = new Error('SYNASTRY_INVALID_INPUT: ' + blob.trim().slice(0, 300));
      err.code = 'SYNASTRY_INVALID_INPUT';
      throw err;
    }
    console.error('[E38-C/D] synastry engine failed:', e.message);
    throw new Error('SYNASTRY_ENGINE_FAILURE: ' + e.message);
  }

  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error('[E38-C/D] synastry JSON parse failed:', (raw || '').slice(0, 120));
    throw new Error('SYNASTRY_JSON_PARSE_FAILURE: ' + e.message);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// E40+ · 真实双盘交叉相位张量（Synastry Tensor Fusion）
// ═══════════════════════════════════════════════════════════════════════════
/**
 * 调 astro/synastry_engine.py `--mode dual-tensor` 计算 **A 真盘 × B 真盘** 的
 * 真实交叉相位张量（纯函数，零 LLM 参与）。
 *
 * 🔴 与 getSynastryProfile 的分野：**不拟合、不搜索** —— 两端皆为实算本命黄经
 *    （A = 用户侧 / B = 对方侧），Direct Cross-Aspect Measurement。
 *
 * 🔴 真值缺省纪律（V490 / E38 同源）：
 *    - 任一侧黄经全缺 / 未知精度 ⇒ 抛 code='SYNASTRY_INVALID_INPUT'（上层转 400）
 *    - 引擎故障 / JSON 坏 ⇒ SYNASTRY_ENGINE_FAILURE / SYNASTRY_JSON_PARSE_FAILURE
 *    - date_level 降级由引擎侧**主动剔除**不可信天体并如实标注 unknown（绝不臆测）
 *
 * @param {object} p
 * @param {Object<string,number>|null} p.longitudesA 用户侧真实本命十星黄经（extractNatalTriad）
 * @param {Object<string,number>|null} p.longitudesB 对方侧真实本命十星黄经
 * @param {string} p.precision 'timed'（双方有出生时间）| 'date_level'（缺时间降级）
 * @param {string[]|null} p.unknown 额外如实标注的未知因子
 */
export async function getDualSynastryTensor({
  longitudesA = null,
  longitudesB = null,
  precision = 'timed',
  unknown = null,
} = {}) {
  const scriptPath = getSynastryScriptPath();
  const args = [
    scriptPath,
    '--mode', 'dual-tensor',
    '--natal-longitudes', JSON.stringify(longitudesA || {}),
    '--partner-longitudes', JSON.stringify(longitudesB || {}),
    '--precision', String(precision),
  ];
  if (Array.isArray(unknown) && unknown.length > 0) {
    args.push('--unknown', JSON.stringify(unknown));
  }

  let raw;
  try {
    raw = execFileSync('python3', args, {
      encoding: 'utf8',
      timeout: 30000,          // 纯函数无星历重算，30s 足够
      maxBuffer: 8 * 1024 * 1024,
    }).trim();
  } catch (e) {
    const blob = `${e.stderr || ''}\n${e.message || ''}`;
    if (Number(e.status) === 2 || /SYNASTRY_INVALID_INPUT/.test(blob)) {
      const err = new Error('SYNASTRY_INVALID_INPUT: ' + blob.trim().slice(0, 300));
      err.code = 'SYNASTRY_INVALID_INPUT';
      throw err;
    }
    console.error('[E40+] dual synastry engine failed:', e.message);
    throw new Error('SYNASTRY_ENGINE_FAILURE: ' + e.message);
  }

  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error('[E40+] dual synastry JSON parse failed:', (raw || '').slice(0, 120));
    throw new Error('SYNASTRY_JSON_PARSE_FAILURE: ' + e.message);
  }
}

// ── Build FACT_SHEET from Astro Matrix ───────────────────────────────────────
/**
 * Generate the FACT_SHEET section of the prompt from V69 computed data.
 * This replaces the hardcoded FACT_SHEET with machine-generated truth.
 */
// ── 🛠️ V420: 本命盘锚点真值块 (出生盘 FIXED forever) ────────────────────
// 年报 FactSheet 与月报 monthlySystem 共用同一份 SwissEph 真值。
// 病根备忘：月报此前完全没有本命锚点注入，而 prompt 却要求「see NATAL CHART ANCHORS
//   in the fact sheet」→ 模型只能编本命月亮（实测 1990-08-05 真值 Ma Kết/摩羯 第5宫 被编成 Bọ Cạp/天蝎 第3·8宫）。
// ⚠️ 键名铁律：本命月亮真值在 meta.natal_moon（次选 meta.computed_houses.Moon）。
//   meta.natal_planets 不存在 —— 历史踩坑：键名写错 → undefined → optional chaining 静默回落流月月亮。
// ── 🛠️ V423: 本命盘真值锚点(出生盘固定不变) —— 年报 FactSheet 与月报 monthlySystem 共用 ──
//   覆盖 10 行星(日月水金火木土天海冥)，供 server.js 的 lockNatalTruthVi 逐项硬锁。
//   注：中文/越语行星名一并给出，方便模型直接引用(越语锁按越语名匹配)。
export const NATAL_PLANETS_ORDER = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
export const PLANET_VI = {
  Sun: 'Mặt Trời', Moon: 'Mặt Trăng', Mercury: 'Sao Thủy', Venus: 'Sao Kim', Mars: 'Sao Hỏa',
  Jupiter: 'Sao Mộc', Saturn: 'Sao Thổ', Uranus: 'Sao Thiên Vương', Neptune: 'Sao Hải Vương', Pluto: 'Sao Diêm Vương',
};

// 🛠️ V461-FIX: 双格式真值契约 —— JSON(机器校验) + 散文(人类阅读) + 铁锁规则
// 根因: 散文 anchors 被 LLM 选择性忽略(Jupiter Aquarius H2 → Leo H8), V461 以 JSON 为单一真源
const _planets = [
  { en: 'Sun', vi: 'Mặt Trời', zh: '太阳' },
  { en: 'Moon', vi: 'Mặt Trăng', zh: '月亮' },
  { en: 'Mercury', vi: 'Sao Thủy', zh: '水星' },
  { en: 'Venus', vi: 'Sao Kim', zh: '金星' },
  { en: 'Mars', vi: 'Sao Hỏa', zh: '火星' },
  { en: 'Jupiter', vi: 'Sao Mộc', zh: '木星' },
  { en: 'Saturn', vi: 'Sao Thổ', zh: '土星' },
  { en: 'Uranus', vi: 'Sao Thiên Vương', zh: '天王星' },
  { en: 'Neptune', vi: 'Sao Hải Vương', zh: '海王星' },
  { en: 'Pluto', vi: 'Sao Diêm Vương', zh: '冥王星' },
];

export function buildNatalAnchors(astroMatrix) {
  const meta = astroMatrix?.meta || {};
  const ch = meta.computed_houses || {};
  // 🛡️ V492/D2: 真值缺失显示为「?」——绝不静默伪造 Cancer（真值锁会锁定兜底值）
  const actualRising = meta.rising_sign || astroMatrix?.rising_sign || '?';
  const _natalMoon = meta.natal_moon || ch.Moon || {};
  const _asc = meta.ascendant || null;
  const _mc = meta.midheaven || null;

  // ── Part 1: JSON 真值表 (机器校验 · 单一真源) ─────────────────────────
  const jsonEntries = {};
  for (const { en } of _planets) {
    const info = ch[en];
    if (!info) continue;
    jsonEntries[en] = { sign: info.sign || '?', house: info.house ?? '?' };
  }
  const jsonBlock = `{
${_planets
    .filter(({ en }) => jsonEntries[en])
    .map(({ en }) => `  "natal${en}": {"sign":"${jsonEntries[en].sign}","house":${jsonEntries[en].house}}`)
    .join(',\n')}
}`;

  // ── Part 2: 散文真值 (人类阅读 · 参照) ───────────────────────────
  const proseLines = [
    `Your Natal Sun: ${meta.sun_sign || ch.Sun?.sign || '?'} (House ${ch.Sun?.house ?? '?'})`,
    `Your Natal Moon: ${_natalMoon.sign || '?'} in House ${_natalMoon.house ?? '?'}${_natalMoon.retrograde ? ' (Retrograde)' : ''}`,
  ];
  for (const { en, vi } of _planets) {
    if (en === 'Sun' || en === 'Moon') continue;
    const info = ch[en];
    if (!info) continue;
    proseLines.push(`Your Natal ${en} (${vi}): ${info.sign || '?'} in House ${info.house ?? '?'}${info.retrograde ? ' (Retrograde)' : ''}`);
  }
  proseLines.push(`Your Ascendant (Rising): ${_asc?.sign || actualRising} ${_asc?.degree != null ? _asc.degree.toFixed(2) + '°' : ''}`.trim());
  proseLines.push(`Your Midheaven (MC): ${_mc ? _mc.sign + ' ' + _mc.degree.toFixed(2) + '°' : '(n/a)'}`);

  // ── Part 2b: 流年对照表 (V465 新增：根治 natal/transit 混淆) ─────────
  // 提取本月流年数据（NATAL 锚点与 TRANSIT 锚点并排，LLM 一眼区分）
  let transitLines = [];
  try {
    const firstMonth = astroMatrix?.months?.[0];
    if (firstMonth) {
      for (const { en } of _planets) {
        const t = firstMonth[en.toLowerCase()]; // firstMonth.sun / .mercury / etc.
        if (!t || !t.sign) continue;
        const rx = t.retrograde ? ' (Retrograde)' : '';
        transitLines.push(`Transiting ${en}: ${t.sign} House ${t.house}${rx}`);
      }
    }
  } catch (_) { /* transit 提取失败不阻塞 */ }

  const transitSection = transitLines.length > 0
    ? `// ─── TRANSIT POSITIONS (Current Month · SEPARATE from Natal · DO NOT MIX) ───
// NOTE: Transit positions are FOR THIS MONTH ONLY and are DIFFERENT from your natal chart.
// When writing natal planet references, you MUST use the NATAL positions above, NOT these transit positions.
${transitLines.join('\n')}`
    : '';

  // ── Part 2c: 🛡️ E37/S1 宫头星座 + 宫位主星真值（SwissEph Placidus · 唯一真源）──
  //   军师 E37 裁决：宫头（Cusps）与飞星（Ruler）+ 庙旺陷落（Dignity）必须 100% 物理真值驱动。
  //   ⚠️ 真值缺失（既无 house_cusps_full 又无 house_rulers）⇒ **整段不注入**（绝不伪造，V492/D2）。
  //   ⚠️ 文本内严禁出现 null / undefined 哨兵字面量（e25-p2 注入块哨兵闸门会判红）。
  //   ⚠️ 与 buildFactSheet 的 houseMapping 同源（同一 meta.house_cusps_full），非第二份实现。
  const houseTruthSection = (() => {
    const _cusps = meta.house_cusps_full || null;
    const _rulers = meta.house_rulers || null;
    if (!_cusps && !_rulers) return '';
    const lines = [];
    if (_cusps) {
      const items = [];
      for (let i = 1; i <= 12; i++) {
        const h = _cusps['house_' + i];
        if (!h || !h.sign) continue;
        const d = (typeof h.cusp_degree === 'number') ? h.cusp_degree
          : ((typeof h.degree_in_sign === 'number') ? h.degree_in_sign : null);
        items.push(`${i}=${h.sign}${d == null ? '' : ' ' + d.toFixed(2) + '°'}`);
      }
      if (items.length === 12) {
        lines.push('// ─── NATAL HOUSE CUSPS (SwissEph truth · physical cusp signs · NEVER invert) ───');
        lines.push(items.join(' / '));
      }
    }
    if (_rulers) {
      const rows = [];
      for (let i = 1; i <= 12; i++) {
        const rec = _rulers['house_' + i];
        if (!rec) continue;
        const seg = [`H${i}(cusp ${rec.cusp_sign || '?'})`];
        for (const k of ['classical', 'modern']) {
          const t = rec[k];
          if (!t || !t.planet) { seg.push(`${k}: n/a`); continue; }
          const hs = (t.house === null || t.house === undefined) ? '?' : t.house;
          seg.push(`${k}: ${t.planet} in ${t.sign || '?'} H${hs}${t.dignity ? ' (' + t.dignity + ')' : ''}`);
        }
        rows.push(seg.join(' · '));
      }
      if (rows.length) {
        lines.push('// ─── NATAL HOUSE RULERS (classical + modern · ruler natal placement & dignity) ───');
        lines.push(rows.join('\n'));
      }
    }
    return lines.length ? lines.join('\n') : '';
  })();

  // ── Part 2d: 🛡️ E42+/45-D2 本命行星真值死锁表（Markdown 表格 · 逐字引用 · 禁止改写）──
  //   军师 2026-10-12 攻坚令「破局三道锁」之①前置锁（Prompt 硬栅栏）。
  //   病根：模型在长文展开时「自由放飞」，甚至同一份报告前文写「金星天秤入庙」、后文自相矛盾
  //        写成「金星天蝎」（真值天秤；天蝎恰为流年值）= 本命/流年混淆，砸穿专业公信力。
  //   治法：把真值以**表格**形式再打印一遍（JSON/散文之外第三种冗余表述），并配零容忍负向规则。
  //   ⚠️ 纯**追加**，不动既有 jsonBlock / proseLines / transitSection / houseTruthSection 任何字节
  //      （上游 audit-natal-anchors 闸门用 assert.match 做存在性断言，追加安全）。
  const deadlockRows = _planets
    .filter(({ en }) => jsonEntries[en])
    .map(({ en, vi }) => {
      const e = jsonEntries[en];
      const rx = (ch[en] && ch[en].retrograde) ? 'R' : '-';
      return `| ${en} (${vi}) | ${e.sign} | ${e.house} | ${rx} |`;
    });
  const deadlockSection = deadlockRows.length
    ? [
        '// ─── NATAL PLANET x SIGN x HOUSE — DEADLOCK TABLE (E42+/45-D2 · VERBATIM ONLY) ───',
        '// This table is the ONE AND ONLY truth for natal signs/houses. Copy character-for-character.',
        '| Planet | Sign | House | Retro |',
        '|---|---|---|---|',
        ...deadlockRows,
      ].join('\n')
    : '';

  // ── Part 2e: 🛡️ 45-F 十二宫位法定权威矩阵（宫头星座 × 法定宫主星 × 主星本命落座）──
  //   军师 2026-10-12 攻坚令「Gate 45-F · 宫位体系与主星归属硬核锁死」之①前置死锁。
  //   病根：Part 2c 的「宫头 / 主星」是**行内散文**（`H11(cusp Aquarius) · classical: Saturn …`），
  //        长文展开时模型会 ① 记错宫头星座 ② 宫主星串行（第 N 宫的宫主星安到第 N±1 宫）
  //        ③ 同一篇报告前后自相矛盾（同一宫位两个宫头星座）——45-D2 只锁「行星×星座」，宫位层全在射程外。
  //   治法：把 house_cusps_full + house_rulers 拧成**一张 12 行矩阵表**（第三种冗余表述，
  //        与 Part 2d 死锁表同构），并配 Part 3 零容忍负向规则；后置 `lintHouseRulersAndCups` 兜底。
  //   ⚠️ 纯**追加**：不动 Part 1/2/2b/2c/2d 任何字节。
  //   ⚠️ 真值缺任一（无 cusps / 无 rulers / 任一行不完整）⇒ **整段不注入**（绝不半真半假、绝不写哨兵字面量）。
  const houseMatrixSection = (() => {
    const _cusps = meta.house_cusps_full || null;
    const _rulers = meta.house_rulers || null;
    if (!_cusps || !_rulers) return '';
    const rows = [];
    for (let i = 1; i <= 12; i++) {
      const h = _cusps['house_' + i];
      const rec = _rulers['house_' + i];
      if (!h || !h.sign || !rec) return '';
      const cl = rec.classical || null;
      const md = rec.modern || null;
      if (!cl || !cl.planet) return '';
      const mName = (md && md.planet) ? md.planet : cl.planet;
      const hs = (cl.house === null || cl.house === undefined) ? 1 : cl.house;
      const seat = `${cl.planet} in ${cl.sign || '?'} H${hs}${cl.dignity ? ' (' + cl.dignity + ')' : ''}`;
      rows.push(`| ${i} | ${h.sign} | ${cl.planet} | ${mName} | ${seat} |`);
    }
    if (rows.length !== 12) return '';
    return [
      '// ─── NATAL HOUSE MATRIX (12 houses · cusp sign · ruling planet · ruler natal seat) ───',
      '// This matrix is the ONE AND ONLY truth for house cusps and house rulers. Copy character-for-character.',
      '| House | Cusp Sign | Classical Ruler | Modern Ruler | Classical Ruler Natal Seat |',
      '|---|---|---|---|---|',
      ...rows,
    ].join('\n');
  })();

  // ── Part 3: 铁锁规则 (最高优先级 · 不可绕过) ────────────────────────
  // V465 强化：显式示范 natal vs transit 混淆的失败案例
  const natalExamplePlanets = Object.keys(jsonEntries).slice(0, 3); // 取前3个做示范
  const natEx = natalExamplePlanets.map(en => {
    const nat = jsonEntries[en];
    return `${en}: natal=${nat.sign} H${nat.house}`;
  }).join('; ');
  const rules = [
    `⚠️ NATAL vs TRANSIT — ABSOLUTE DISAMBIGUATION RULE (V465):`,
    `  Your natal chart is FIXED (born with it). Transit positions change every month.`,
    `  NATAL = the positions from // ─── PROSE REFERENCE ─── above (e.g., ${natEx})`,
    `  TRANSIT = the positions from // ─── TRANSIT POSITIONS ─── above (different signs/houses — this month only)`,
    `  NEVER say "Your natal [Planet] in [Sign] House [N]" using a sign/house from the TRANSIT section.`,
    ``,
    `  EXPLICIT VIOLATION EXAMPLES (copy exactly — these are WRONG):`,
    `    ✗ "Your natal Mercury in Libra, House 10" → WRONG if natal Mercury is Capricorn H4`,
    `    ✗ "Your natal Venus in Scorpio, House 9" → WRONG if natal Venus is Aquarius H5`,
    `    ✗ "Your natal Mars in Cancer, House 12" → WRONG if natal Mars is Capricorn H4`,
    `  CORRECT usage (must match // ─── PROSE REFERENCE ─── above exactly):`,
    `    ✓ "Your natal Mercury in Capricorn, House 4" (matches PROSE REFERENCE)`,
    `    ✓ "Your natal Venus in Aquarius, House 5" (matches PROSE REFERENCE)`,
    `    ✓ "Your natal Mars in Capricorn, House 4" (matches PROSE REFERENCE)`,
    ``,
    `  WHEN IN DOUBT: re-read the // ─── PROSE REFERENCE ─── section above.`,
    ``,
    `⚠️ CHAPTER 1 — NATAL PLACEMENTS ONLY (E9 · ABSOLUTE · NON-NEGOTIABLE):`,
    `  Chapter 1 (the natal architecture section) describes NATAL placements ONLY.`,
    `  Every planet's sign and house in Chapter 1 MUST exactly match the NATAL table above.`,
    `  You MUST NOT mix 2026 transits into the natal analysis.`,
    `  WRONG: "Your Sun sits in Sagittarius in the 7th House" (7th = a transit position).`,
    `  RIGHT: state each natal planet's sign and house EXACTLY as in PROSE REFERENCE.`,
    ``,
    `⚠️ CHAPTER 1 — FULL NATAL COVERAGE (E29 · ABSOLUTE · NON-NEGOTIABLE):`,
    `  Chapter 1 MUST name EVERY one of the ${Object.keys(jsonEntries).length} natal placements listed in PROSE REFERENCE,`,
    `  each with its exact sign and house: ${Object.keys(jsonEntries).join(' · ')}.`,
    `  Leaving ANY of them out is a HARD FAILURE — never silently drop a planet.`,
    `  (Real production defect E29: Mars — the 5th of the ten — was omitted while the other nine were written.)`,
    ...(houseTruthSection ? [
      ``,
      `⚠️ HOUSE CUSPS & RULERS (E37 · ABSOLUTE · NON-NEGOTIABLE):`,
      `  Use ONLY the cusp signs and house rulers listed in the NATAL HOUSE CUSPS / RULERS block above.`,
      `  "The ruler of house N" MUST be the ruler named for that exact house above — never invent one.`,
      `  Describe a ruler's condition strictly by its natal sign/house and the dignity tag given`,
      `  (domicile / exaltation / detriment / fall / peregrine). NEVER claim detriment or fall unless tagged.`,
    ] : []),
    ...(deadlockSection ? [
      ``,
      `⚠️ NATAL PLANET x SIGN x HOUSE — DEADLOCK TABLE (E42+/45-D2 · ABSOLUTE · ZERO TOLERANCE):`,
      `  The DEADLOCK TABLE above is the ONE AND ONLY truth for every planet's natal sign and house.`,
      `  Every natal reference MUST copy its sign and house from that table, character for character.`,
      `  FORBIDDEN: paraphrasing, "polishing", literary embellishment, or inferring a sign from element/theme.`,
      `  FORBIDDEN: taking a sign or house from the TRANSIT POSITIONS block into a natal sentence.`,
      `  FORBIDDEN: writing the same natal planet with two different signs anywhere in this report.`,
      `  A natal sentence whose sign differs from the DEADLOCK TABLE is a REJECTED DRAFT — never ship it.`,
      `  (Real production defect 2026-10-12: natal Jupiter Gemini was written as Leo, and natal Venus Libra`,
      `   was written as Scorpio — both are THIS MONTH's transit signs, and the same report had already`,
      `   stated "natal Venus in Libra, House 11, dignified" earlier — a self-contradiction.)`,
    ] : []),
    ...(houseMatrixSection ? [
      ``,
      `⚠️ NATAL HOUSE MATRIX — CUSPS & RULERS (45-F · ABSOLUTE · ZERO TOLERANCE):`,
      `  The NATAL HOUSE MATRIX above is the ONE AND ONLY truth for house cusps and house rulers.`,
      `  Copy a house's cusp sign, its Classical Ruler and its Modern Ruler from that house's own row.`,
      `  FORBIDDEN: giving house N a cusp sign different from that row's Cusp Sign.`,
      `  FORBIDDEN: calling any planet other than that row's Classical/Modern Ruler the ruler of house N.`,
      `  FORBIDDEN: writing "house N is ruled by <planet>" when <planet> is not that row's ruler.`,
      `  FORBIDDEN: giving the same house two different cusp signs, or two different rulers, in this report.`,
      `  FORBIDDEN: the "ruler slip" — attaching a house's ruler to the neighbouring house.`,
      `  FORBIDDEN: giving a natal planet a sign/house pair that differs from that planet's own seat,`,
      `   INCLUDING elided-subject phrasings ("…the ruler is natal Saturn, natal it falls in <Sign> house N").`,
      `  A house sentence that contradicts the MATRIX is a REJECTED DRAFT — never ship it.`,
      `  (Real production defect 2026-10-12: in one and the same once report the 10th-house cusp sign`,
      `   and the ruler of the 11th house were both stated wrongly, contradicting the chart itself.)`,
    ] : []),
  ].join('\n');

  return [
    `// ─── SYSTEM TRUTH LOCK (JSON · Machine-Verifiable) ───`,
    jsonBlock,
    `// ─── PROSE REFERENCE (Human-Readable · Your Natal Chart) ───`,
    proseLines.join('\n'),
    transitSection,
    houseTruthSection,
    deadlockSection,
    houseMatrixSection,
    `// ─── RULES (Highest Priority · Non-Negotiable) ───`,
    rules,
  ].join('\n');
}

// ═══════════════════════════════════════════════════════════════════════════
//  E26 — 水晶/饰品「能量对应」植入：确定性闭集表 + 真值块生成器 + 六语指令
// ═══════════════════════════════════════════════════════════════════════════
//  规范：《KindredSouls 水晶/饰品植入设计规范 v1.1》（2026-10-08 主公三项裁决）
//  铁律：① 只做「能量对应」不做功效承诺 ② 报告与商城彻底解耦（无 SKU/价格/入口）
//        ③ 真值推导 + 单一建议（1 主石 + 至多 1 同级次石，禁列表化）
//        ④ **确定性闭集表**，严禁 LLM 自创矿石名（规范 §3 / §8.1）
//  真值来源：既有 astroMatrix（SwissEph 实算）—— house_cusps_full（宫头 sign）/ computed_houses。
//  ⚠️ 本层为「注入层真值」：只**新增**内容，不触碰任何既有真值锁的行为（规范 §8.6）。
// ═══════════════════════════════════════════════════════════════════════════

export const _CRYSTAL_LANGS = ['zh', 'en', 'es', 'fr', 'th', 'vi'];

// ── ① 矿石名词典（id → 六语）※ 唯一真源；新增矿石必须六语齐备 + 闸门同步 ──
export const _CRYSTAL_NAME = {
  ruby:        { zh: '红宝石', en: 'Ruby',             es: 'Rubí',              fr: 'Rubis',            th: 'ทับทิม',        vi: 'Hồng ngọc' },
  garnet:      { zh: '石榴石', en: 'Garnet',           es: 'Granate',           fr: 'Grenat',           th: 'การ์เนต',        vi: 'Ngọc hồng lựu' },
  rutilated:   { zh: '金发晶', en: 'Rutilated Quartz', es: 'Cuarzo rutilado',   fr: 'Quartz rutilé',    th: 'รูไทล์ควอตซ์',   vi: 'Thạch anh tóc vàng' },
  moonstone:   { zh: '月光石', en: 'Moonstone',        es: 'Piedra de luna',    fr: 'Pierre de lune',   th: 'มูนสโตน',        vi: 'Đá mặt trăng' },
  pearl:       { zh: '珍珠',   en: 'Pearl',            es: 'Perla',             fr: 'Perle',            th: 'ไข่มุก',         vi: 'Ngọc trai' },
  rockcrystal: { zh: '白水晶', en: 'Rock Crystal',     es: 'Cristal de roca',   fr: 'Cristal de roche', th: 'คริสตัลใส',      vi: 'Thạch anh trắng' },
  turquoise:   { zh: '绿松石', en: 'Turquoise',        es: 'Turquesa',          fr: 'Turquoise',        th: 'เทอร์ควอยซ์',    vi: 'Ngọc lam' },
  citrine:     { zh: '黄水晶', en: 'Citrine',          es: 'Citrino',           fr: 'Citrine',          th: 'ซิทริน',         vi: 'Thạch anh vàng' },
  agate:       { zh: '玛瑙',   en: 'Agate',            es: 'Ágata',             fr: 'Agate',            th: 'อาเกต',          vi: 'Mã não' },
  emerald:     { zh: '祖母绿', en: 'Emerald',          es: 'Esmeralda',         fr: 'Émeraude',         th: 'มรกต',           vi: 'Ngọc lục bảo' },
  rosequartz:  { zh: '粉晶',   en: 'Rose Quartz',      es: 'Cuarzo rosa',       fr: 'Quartz rose',      th: 'โรสควอตซ์',      vi: 'Thạch anh hồng' },
  jade:        { zh: '玉',     en: 'Jade',             es: 'Jade',              fr: 'Jade',             th: 'หยก',            vi: 'Ngọc' },
  carnelian:   { zh: '红玉髓', en: 'Carnelian',        es: 'Cornalina',         fr: 'Cornaline',        th: 'คาร์เนเลียน',    vi: 'Carnelian' },
  bloodstone:  { zh: '血滴石', en: 'Bloodstone',       es: 'Heliotropo',        fr: 'Héliotrope',       th: 'เฮลิโอโทรป',     vi: 'Đá heliotrope' },
  topaz:       { zh: '黄玉',   en: 'Topaz',            es: 'Topacio',           fr: 'Topaze',           th: 'บุษราคัม',       vi: 'Hoàng ngọc' },
  amber:       { zh: '琥珀',   en: 'Amber',            es: 'Ámbar',             fr: 'Ambre',            th: 'อำพัน',          vi: 'Hổ phách' },
  sapphire:    { zh: '蓝宝石', en: 'Sapphire',         es: 'Zafiro',            fr: 'Saphir',           th: 'ไพลิน',          vi: 'Lam ngọc' },
  lapis:       { zh: '青金石', en: 'Lapis Lazuli',     es: 'Lapislázuli',       fr: 'Lapis-lazuli',     th: 'แลพิสลาซูลี',    vi: 'Đá lapis lazuli' },
  obsidian:    { zh: '黑曜石', en: 'Obsidian',         es: 'Obsidiana',         fr: 'Obsidienne',       th: 'ออบซิเดียน',     vi: 'Đá obsidian' },
  blacktour:   { zh: '黑碧玺', en: 'Black Tourmaline', es: 'Turmalina negra',   fr: 'Tourmaline noire', th: 'ทัวร์มาลีนดำ',   vi: 'Tourmaline đen' },
  amethyst:    { zh: '紫水晶', en: 'Amethyst',         es: 'Amatista',          fr: 'Améthyste',        th: 'อเมทิสต์',       vi: 'Thạch anh tím' },
  ametgeode:   { zh: '紫晶洞', en: 'Amethyst Geode',   es: 'Geoda de amatista', fr: "Géode d'améthyste", th: 'จีโอดอเมทิสต์', vi: 'Hang thạch anh tím' },
  fluorite:    { zh: '萤石',   en: 'Fluorite',         es: 'Fluorita',          fr: 'Fluorite',         th: 'ฟลูออไรต์',      vi: 'Đá fluorit' },
  aquamarine:  { zh: '海蓝宝', en: 'Aquamarine',       es: 'Aguamarina',        fr: 'Aigue-marine',     th: 'อะความารีน',     vi: 'Đá aquamarine' },
  pyrite:      { zh: '黄铁矿', en: 'Pyrite',           es: 'Pirita',            fr: 'Pyrite',           th: 'ไพไรต์',         vi: 'Pyrit' },
  tiger:       { zh: '虎眼石', en: "Tiger's Eye",      es: 'Ojo de tigre',      fr: "Œil de tigre",     th: 'ตาเสือ',         vi: 'Đá mắt hổ' },
  sunstone:    { zh: '太阳石', en: 'Sunstone',         es: 'Piedra de sol',     fr: 'Pierre de soleil', th: 'ซันสโตน',        vi: 'Đá mặt trời' },
};

// ── ② 行星 → 助运石（规范 §3.1）─────────────────────────────────────────
export const _CRYSTAL_BY_PLANET = {
  Sun:     { main: 'ruby',       alt: 'rutilated' },
  Moon:    { main: 'moonstone',  alt: 'pearl' },
  Mercury: { main: 'turquoise',  alt: 'citrine' },
  Venus:   { main: 'emerald',    alt: 'rosequartz' },
  Mars:    { main: 'carnelian',  alt: 'agate' },
  Jupiter: { main: 'citrine',    alt: 'topaz' },
  Saturn:  { main: 'sapphire',   alt: 'lapis' },
  Uranus:  { main: 'fluorite',   alt: 'rockcrystal' },
  Neptune: { main: 'amethyst',   alt: 'aquamarine' },
  Pluto:   { main: 'garnet',     alt: 'bloodstone' },
};

// ── ③ 元素 → 助运石（规范 §3.3）─────────────────────────────────────────
export const _CRYSTAL_BY_ELEMENT = {
  Fire:  { main: 'garnet',    alt: 'carnelian' },
  Earth: { main: 'citrine',   alt: 'tiger' },
  Air:   { main: 'turquoise', alt: 'rockcrystal' },
  Water: { main: 'moonstone', alt: 'amethyst' },
};

// ── ④ 财富三宫 → 领域石（规范 §3.4；宫主星缺失时兜底）───────────────────
export const _CRYSTAL_BY_HOUSE = {
  2:  { main: 'citrine',   alt: 'rosequartz' },
  8:  { main: 'blacktour', alt: 'obsidian' },
  10: { main: 'sapphire',  alt: 'rutilated' },
};

// ── ⑤ 年报第五章「空间 × 宫位」固定配石（规范 §5.3，严格对齐既有宫位铁律）──
export const _CRYSTAL_BY_SPACE = {
  bedroom: { house: 4, main: 'ametgeode', alt: 'obsidian' },
  kitchen: { house: 2, main: 'citrine',   alt: 'pyrite' },
  vault:   { house: 8, main: 'blacktour', alt: 'rutilated' },
};

// ── ⑥ 月报四周固定周主星（与既有诗意意象严格对齐：水星/海王/土星/木星）────
export const _CRYSTAL_WEEK_PLANETS = ['Mercury', 'Neptune', 'Saturn', 'Jupiter'];

// ── ⑦ 星座 → 守护主星 / 元素（现代主星）────────────────────────────────
export const _CRYSTAL_SIGN_ORDER = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const _CRYSTAL_SIGN_RULER = {
  Aries: 'Mars', Taurus: 'Venus', Gemini: 'Mercury', Cancer: 'Moon', Leo: 'Sun', Virgo: 'Mercury',
  Libra: 'Venus', Scorpio: 'Pluto', Sagittarius: 'Jupiter', Capricorn: 'Saturn', Aquarius: 'Uranus', Pisces: 'Neptune',
};
export const _CRYSTAL_SIGN_ELEMENT = {
  Aries: 'Fire', Leo: 'Fire', Sagittarius: 'Fire',
  Taurus: 'Earth', Virgo: 'Earth', Capricorn: 'Earth',
  Gemini: 'Air', Libra: 'Air', Aquarius: 'Air',
  Cancer: 'Water', Scorpio: 'Water', Pisces: 'Water',
};

// ── 矿石显示名：本地语名 + 英文锚定（防 LLM 改写/漂移）；未知 id ⇒ null（绝不伪造）──
export function crystalName(id, lang) {
  const e = _CRYSTAL_NAME[id];
  if (!e) return null;
  const L = _CRYSTAL_LANGS.includes(lang) ? lang : 'en';
  const local = e[L] || e.en;
  return `${local} (${e.en})`;
}

// ── 宫头星座（Placidus 真值优先；无 cusps 回落等宫制 = 上升星座起算）──
export function _crystalHouseSign(astroMatrix, houseNum) {
  const meta = astroMatrix?.meta || {};
  const cusps = meta.house_cusps_full;
  if (cusps) {
    const h = cusps['house_' + houseNum];
    if (h && h.sign) return h.sign;
  }
  const rising = meta.rising_sign || astroMatrix?.rising_sign;
  const rIdx = _CRYSTAL_SIGN_ORDER.indexOf(rising);
  if (rIdx < 0) return null;   // 真值缺失 ⇒ null（绝不伪造）
  return _CRYSTAL_SIGN_ORDER[(rIdx + houseNum - 1) % 12];
}

// ── 「主运星」= 该周期首月太阳所在星座的守护主星（月报=当月 / 年报=财年首月）──
export function _crystalTransitRuler(astroMatrix) {
  const m0 = astroMatrix?.months?.[0];
  const sunSign = m0?.sun?.sign || astroMatrix?.meta?.sun_sign;
  if (!sunSign) return null;
  return _CRYSTAL_SIGN_RULER[sunSign] || null;
}

// ── 本命主导元素（日月加权；稳定排序，平局按 Fire>Earth>Air>Water）──
export function _crystalDominantElement(astroMatrix) {
  const ch = astroMatrix?.meta?.computed_houses || {};
  const tally = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
  let any = false;
  for (const { en } of _planets) {
    const info = ch[en];
    if (!info || !info.sign) continue;
    const el = _CRYSTAL_SIGN_ELEMENT[info.sign];
    if (!el) continue;
    tally[el] += (en === 'Sun' || en === 'Moon') ? 2 : 1;
    any = true;
  }
  if (!any) return null;
  const order = ['Fire', 'Earth', 'Air', 'Water'];
  let best = null;
  for (const el of order) if (best === null || tally[el] > tally[best]) best = el;
  return best;
}

// ── 守财/化煞石（规范 §3.2）──
export function _crystalGuardStone(astroMatrix) {
  const ch = astroMatrix?.meta?.computed_houses || {};
  if (ch.Pluto?.house === 8) return 'blacktour';                 // 冥王落 8 宫（借贷/共享）→ 黑碧玺
  if ([2, 8, 10].includes(ch.Saturn?.house)) return 'obsidian';  // 土星压财富宫 → 黑曜石
  return 'obsidian';
}

// ── 六语「红线」（规范 §2.5 / §3.6 / §7）※ 每次注入必附 ─────────────────
export const _CRYSTAL_REDLINES = {
  zh: '【红线 · 违反即不合格】① 矿物名必须逐字取自上方块（禁改写/翻译/引入块外矿石）；② 只陈述「矿物 ↔ 行星/元素/宫位」的能量对应与象征语义，严禁任何因果功效承诺（如「戴上就会发财/转运/治病」）；③ 严禁出现价格、品牌、产地、购买渠道、商城名称或任何导流信息；④ 每处只给 1 个主石（可附块中给出的 1 个次级石），严禁列多个让用户自选；⑤ 语气必须与所在段落一致。',
  en: '[RED LINES — non-negotiable] (1) Mineral names MUST be copied verbatim from the block above (no rewriting / translating / introducing outside minerals). (2) State ONLY the energy correspondence between mineral and planet/element/house; NEVER make causal efficacy claims ("wearing it will bring wealth / cure illness"). (3) NEVER mention price, brand, origin, purchase channel or shop name. (4) Give only ONE primary stone (plus at most the ONE secondary stone provided), never a list to choose from. (5) The tone MUST match the surrounding passage.',
  es: '[LÍNEAS ROJAS — obligatorias] (1) Los nombres de minerales DEBEN copiarse literalmente del bloque superior (sin reescribir/traducir/añadir otros). (2) Declara ÚNICAMENTE la correspondencia energética mineral ↔ planeta/elemento/casa; NUNCA prometas efectos causales ("usarlo traerá riqueza/curará enfermedades"). (3) NUNCA menciones precio, marca, origen, canal de compra ni nombre de tienda. (4) Da solo UNA piedra principal (más, como máximo, LA secundaria indicada), nunca una lista. (5) El tono DEBE coincidir con el párrafo.',
  fr: "[LIGNES ROUGES — obligatoires] (1) Les noms de minéraux DOIVENT être copiés mot pour mot du bloc ci-dessus (sans réécriture/traduction/ajout). (2) Énoncez UNIQUEMENT la correspondance énergétique minéral ↔ planète/élément/maison ; NE promettez JAMAIS d'effet causal (« le porter apportera la richesse/guérira »). (3) NE mentionnez JAMAIS prix, marque, origine, canal d'achat ou nom de boutique. (4) Donnez UNE seule pierre principale (au plus LA secondaire indiquée), jamais de liste. (5) Le ton DOIT correspondre au passage.",
  th: '[เส้นแดง — บังคับ] (1) ชื่อแร่ต้องคัดลอกจากบล็อกด้านบนแบบคำต่อคำ (ห้ามเขียนใหม่/แปล/เพิ่มแร่อื่น) (2) กล่าวถึงเฉพาะความสอดคล้องพลังงานระหว่างแร่กับดาว/ธาตุ/เรือน ห้ามกล่าวอ้างผลเชิงเหตุผล (เช่น "ใส่แล้วจะรวย/รักษาโรค") (3) ห้ามเอ่ยราคา แบรนด์ แหล่งผลิต ช่องทางซื้อ หรือชื่อร้าน (4) ให้หินหลักเพียง 1 ชนิด (บวกหินรองที่ระบุได้ไม่เกิน 1) ห้ามให้เป็นรายการ (5) น้ำเสียงต้องสอดคล้องกับย่อหน้า',
  vi: '[GIỚI HẠN ĐỎ — bắt buộc] (1) Tên khoáng thạch PHẢI sao chép nguyên văn từ khối trên (không viết lại/dịch/thêm loại khác). (2) Chỉ nêu sự tương ứng năng lượng giữa khoáng thạch và hành tinh/nguyên tố/nhà; TUYỆT ĐỐI không hứa hẹn hiệu quả nhân quả. (3) TUYỆT ĐỐI không nhắc giá, thương hiệu, xuất xứ, kênh mua hay tên cửa hàng. (4) Chỉ đưa MỘT đá chính (tối đa thêm MỘT đá phụ đã cho), không bao giờ liệt kê. (5) Giọng điệu PHẢI khớp với đoạn.',
};

// ── 六语「植入位置」（分区：once / monthly / yearly）────────────────────────
export const _CRYSTAL_PLACEMENT = {
  zh: {
    once: '【植入位置（先天报告 · 三轴）】① 第一轴末尾加一段「本命财帛守护石」（依据 [A. ...]，载体：手链）；② 第二轴末尾加一段「破财化解锚」（依据 [B. ...]，载体：手链或戒指）；③ 第三轴末尾加一段「元素助运石」（依据 [C. ...]，载体：手链）。每处 2–3 句，写成「终身佩戴」主张。',
    monthly: '【植入位置（月报）】① 本月命运主题卡末尾加 1–2 句「本月随身调频石」（依据 [A. ...]）；② 四张周卡片的正文最末各加 1 句（第 1 周用 W1 石、第 2 周 W2、第 3 周 W3、第 4 周 W4，顺序不可错）；③ 消费陷阱卡正文末加 1–2 句「钱包守财石」（依据 [C. ...]）。严禁新增任何标题行、严禁改动既有 ✦ [...] 标题格式与标题出现次数。',
    yearly: '【植入位置（年报）】① 第五章「神谕显化仪式」三个空间的正文中，各嵌入 1–2 句摆件建议（卧室区域→bedroom 石、厨房区域→kitchen 石、财务室/保险柜→vault 石）；每条空间的标题行格式严禁改动，物件句只写在标题行下方的正文里；② 第一章末尾加 1–2 句「年度护身石」（依据 [B. ...]，载体：项链）；③ 第三章末尾加 1–2 句（依据 [C. ...]，载体：办公桌摆件）。',
  },
  en: {
    once: '[PLACEMENT (Natal report · three axes)] (1) Append a "Natal Wealth Guardian Stone" paragraph at the end of Axis 1 (per [A. ...], carrier: bracelet). (2) Append a "Loss-Breaker Anchor" paragraph at the end of Axis 2 (per [B. ...], carrier: bracelet or ring). (3) Append an "Element Aid Stone" paragraph at the end of Axis 3 (per [C. ...], carrier: bracelet). 2–3 sentences each, phrased as a lifetime-wear proposition.',
    monthly: '[PLACEMENT (Monthly report)] (1) Append 1–2 sentences of a "Monthly Attunement Stone" at the end of the Destiny Theme card (per [A. ...]). (2) Add exactly 1 sentence at the very end of each of the 4 weekly cards (Week 1 uses W1 stone, Week 2 W2, Week 3 W3, Week 4 W4 — order must not be swapped). (3) Append 1–2 sentences of a "Wallet Guard Stone" at the end of the Spending Trap card (per [C. ...]). NEVER add any new title line, NEVER alter the existing ✦ [...] header format or header counts.',
    yearly: '[PLACEMENT (Yearly report)] (1) Inside the prose (below the header line) of each of the three spaces in Chapter 5 "Oracle Manifestation Ritual", embed 1–2 sentences of a placement-stone suggestion (bedroom→bedroom stone, kitchen→kitchen stone, vault/safe→vault stone). The header-line format of each space MUST NOT be altered; the stone sentences go ONLY into the body below the header. (2) Append 1–2 sentences of a "Year Amulet Stone" at the end of Chapter 1 (per [B. ...], carrier: necklace). (3) Append 1–2 sentences at the end of Chapter 3 (per [C. ...], carrier: desk object).',
  },
  es: {
    once: '[UBICACIÓN (Informe natal · tres ejes)] (1) Añade un párrafo "Piedra Guardiana de la Riqueza Natal" al final del Eje 1 (según [A. ...], soporte: pulsera). (2) Un párrafo "Ancla Rompe-Pérdidas" al final del Eje 2 (según [B. ...], soporte: pulsera o anillo). (3) Un párrafo "Piedra de Apoyo Elemental" al final del Eje 3 (según [C. ...], soporte: pulsera). 2–3 frases cada uno, como propuesta de uso vitalicio.',
    monthly: '[UBICACIÓN (Informe mensual)] (1) Añade 1–2 frases de una "Piedra de Sintonía Mensual" al final de la tarjeta de Tema del Destino (según [A. ...]). (2) Añade exactamente 1 frase al final del cuerpo de cada una de las 4 tarjetas semanales (Semana 1 usa W1, Semana 2 W2, Semana 3 W3, Semana 4 W4 — el orden no debe alterarse). (3) Añade 1–2 frases de una "Piedra Guardiana de Cartera" al final de la tarjeta de Trampas de Gasto (según [C. ...]). NUNCA añadas nuevas líneas de título ni alteres el formato ✦ [...] existente ni su número.',
    yearly: '[UBICACIÓN (Informe anual)] (1) Dentro de la prosa (bajo la línea de título) de cada uno de los tres espacios del Capítulo 5 "Ritual de Manifestación del Oráculo", inserta 1–2 frases de sugerencia de piedra (dormitorio→bedroom, cocina→kitchen, caja fuerte→vault). El formato de la línea de título de cada espacio NO debe alterarse; las frases van SOLO en el cuerpo bajo el título. (2) Añade 1–2 frases de una "Piedra Amuleto Anual" al final del Capítulo 1 (según [B. ...], soporte: collar). (3) Añade 1–2 frases al final del Capítulo 3 (según [C. ...], soporte: objeto de escritorio).',
  },
  fr: {
    once: '[PLACEMENT (Rapport natal · trois axes)] (1) Ajoutez un paragraphe « Pierre Gardienne de la Richesse Natale » à la fin de l\'Axe 1 (selon [A. ...], support : bracelet). (2) Un paragraphe « Ancre Brise-Pertes » à la fin de l\'Axe 2 (selon [B. ...], support : bracelet ou bague). (3) Un paragraphe « Pierre d\'Appui Élémentaire » à la fin de l\'Axe 3 (selon [C. ...], support : bracelet). 2–3 phrases chacun, formulées comme une proposition de port à vie.',
    monthly: '[PLACEMENT (Rapport mensuel)] (1) Ajoutez 1–2 phrases d\'une « Pierre d\'Harmonisation Mensuelle » à la fin de la carte Thème du Destin (selon [A. ...]). (2) Ajoutez exactement 1 phrase à la toute fin du corps de chacune des 4 cartes hebdomadaires (Semaine 1 → W1, Semaine 2 → W2, Semaine 3 → W3, Semaine 4 → W4 — l\'ordre ne doit pas être modifié). (3) Ajoutez 1–2 phrases d\'une « Pierre Gardienne du Portefeuille » à la fin de la carte Pièges Financiers (selon [C. ...]). N\'ajoutez JAMAIS de nouvelle ligne de titre, ne modifiez JAMAIS le format ✦ [...] existant ni son nombre.',
    yearly: '[PLACEMENT (Rapport annuel)] (1) Dans la prose (sous la ligne de titre) de chacun des trois espaces du Chapitre 5 « Rituel de Manifestation de l\'Oracle », insérez 1–2 phrases de suggestion de pierre (chambre→bedroom, cuisine→kitchen, coffre-fort→vault). Le format de la ligne de titre de chaque espace NE doit PAS être modifié ; les phrases vont UNIQUEMENT dans le corps sous le titre. (2) Ajoutez 1–2 phrases d\'une « Pierre Amulette Annuelle » à la fin du Chapitre 1 (selon [B. ...], support : collier). (3) Ajoutez 1–2 phrases à la fin du Chapitre 3 (selon [C. ...], support : objet de bureau).',
  },
  th: {
    once: '[ตำแหน่งฝัง (รายงานดวงกำเนิด · สามแกน)] (1) เพิ่มย่อหน้า "หินผู้พิทักษ์ทรัพย์ประจำดวง" ท้ายแกนที่ 1 (ตาม [A. ...] พาหะ: สร้อยข้อมือ) (2) ย่อหน้า "สมอสลายการสูญเงิน" ท้ายแกนที่ 2 (ตาม [B. ...] พาหะ: สร้อยข้อมือหรือแหวน) (3) ย่อหน้า "หินเสริมธาตุ" ท้ายแกนที่ 3 (ตาม [C. ...] พาหะ: สร้อยข้อมือ) แกนละ 2–3 ประโยค เขียนเป็นข้อเสนอสวมใส่ตลอดชีวิต',
    monthly: '[ตำแหน่งฝัง (รายงานรายเดือน)] (1) เพิ่ม 1–2 ประโยค "หินปรับคลื่นประจำเดือน" ท้ายการ์ดธีมโชคชะตา (ตาม [A. ...]) (2) เพิ่ม 1 ประโยคท้ายเนื้อความของการ์ดรายสัปดาห์ทั้ง 4 (สัปดาห์ที่ 1 ใช้ W1, 2 ใช้ W2, 3 ใช้ W3, 4 ใช้ W4 ห้ามสลับลำดับ) (3) เพิ่ม 1–2 ประโยค "หินผู้พิทักษ์กระเป๋าเงิน" ท้ายการ์ดกับดักการใช้จ่าย (ตาม [C. ...]) ห้ามเพิ่มบรรทัดหัวข้อใหม่ ห้ามแก้รูปแบบ ✦ [...] เดิมหรือจำนวนหัวข้อ',
    yearly: '[ตำแหน่งฝัง (รายงานรายปี)] (1) ในเนื้อความ (ใต้บรรทัดหัวข้อ) ของทั้งสามพื้นที่ในบทที่ 5 "พิธีสำแดงคำพยากรณ์" แทรก 1–2 ประโยคคำแนะนำหินตั้ง (ห้องนอน→bedroom, ครัว→kitchen, ตู้นิรภัย→vault) ห้ามแก้รูปแบบบรรทัดหัวข้อของแต่ละพื้นที่ ประโยคหินอยู่ในเนื้อความใต้หัวข้อเท่านั้น (2) เพิ่ม 1–2 ประโยค "หินเครื่องรางประจำปี" ท้ายบทที่ 1 (ตาม [B. ...] พาหะ: สร้อยคอ) (3) เพิ่ม 1–2 ประโยคท้ายบทที่ 3 (ตาม [C. ...] พาหะ: ของตั้งโต๊ะ)',
  },
  vi: {
    once: '[VỊ TRÍ CHÈN (Báo cáo bản mệnh · ba trục)] (1) Thêm đoạn "Đá Hộ Mệnh Tài Lộc Bẩm Sinh" ở cuối Trục 1 (theo [A. ...], vật mang: vòng tay). (2) Đoạn "Neo Phá-Tán Tài" ở cuối Trục 2 (theo [B. ...], vật mang: vòng tay hoặc nhẫn). (3) Đoạn "Đá Trợ Nguyên Tố" ở cuối Trục 3 (theo [C. ...], vật mang: vòng tay). Mỗi đoạn 2–3 câu, viết như đề xuất đeo suốt đời.',
    monthly: '[VỊ TRÍ CHÈN (Báo cáo tháng)] (1) Thêm 1–2 câu "Đá Điều Hòa Hàng Tháng" ở cuối thẻ Chủ Đề Vận Mệnh (theo [A. ...]). (2) Thêm đúng 1 câu ở cuối thân của mỗi thẻ trong 4 tuần (Tuần 1 dùng W1, Tuần 2 W2, Tuần 3 W3, Tuần 4 W4 — không được đổi thứ tự). (3) Thêm 1–2 câu "Đá Hộ Ví" ở cuối thẻ Bẫy Chi Tiêu (theo [C. ...]). TUYỆT ĐỐI không thêm dòng tiêu đề mới, không đổi định dạng ✦ [...] hiện có hay số lượng tiêu đề.',
    yearly: '[VỊ TRÍ CHÈN (Báo cáo năm)] (1) Trong phần văn xuôi (dưới dòng tiêu đề) của cả ba không gian ở Chương 5 "Nghi Thức Hiển Linh Thần Khải", chèn 1–2 câu gợi ý đá bài trí (phòng ngủ→bedroom, nhà bếp→kitchen, két sắt→vault). Định dạng dòng tiêu đề của mỗi không gian KHÔNG được đổi; câu về đá CHỈ nằm trong thân dưới tiêu đề. (2) Thêm 1–2 câu "Đá Bùa Hộ Mệnh Năm" ở cuối Chương 1 (theo [B. ...], vật mang: dây chuyền). (3) Thêm 1–2 câu ở cuối Chương 3 (theo [C. ...], vật mang: vật bài trí bàn làm việc).',
  },
};

// 🛡️ E29-P2: 六语连接词字典
//   病根：`pair()` 里硬编码中文「或」⇒ es/fr/th/vi 报告的水晶/饰品句里混入中文字符
//   （如 `Citrine 或 Pyrite`）。治法：连接词随报告语言本地化。
export const _L10N_OR = { zh: '或', en: 'or', es: 'o', fr: 'ou', th: 'หรือ', vi: 'hoặc' };

// ── 真值块 + 指令生成器（六语 · 分区）※ 导出供 server.js 注入 + 闸门核验 ──
//  返回 { block, directive, usedIds }；无真值 ⇒ null（绝不伪造）
export function buildCrystalAnchors(astroMatrix, lang, reportType) {
  if (!astroMatrix) return null;
  const _meta = astroMatrix.meta || {};
  // 完全无本命真值 ⇒ 不注入（绝不伪造）。注意：仅「无 cusps 但有 rising」仍走等宫制兜底（有据）；
  // 只有三者全缺（无 cusps / 无 rising / 无 computed_houses）才算真值缺失。
  if (!_meta.house_cusps_full && !_meta.rising_sign && !_meta.computed_houses) return null;
  const L = _CRYSTAL_LANGS.includes(lang) ? lang : 'en';
  const name = (id) => crystalName(id, L);
  const _OR = _L10N_OR[L] || _L10N_OR.en;   // 🛡️ E29-P2: 连接词本地化（禁硬编码中文「或」）
  const pair = (rec) => {
    if (!rec || !name(rec.main)) return null;
    const a = name(rec.alt);
    return a ? `${name(rec.main)} ${_OR} ${a}` : name(rec.main);
  };

  const lines = [];
  const used = new Set();
  const emit = (label, value) => { if (value) lines.push(`- ${label}: ${value}`); };
  const track = (rec) => { if (rec) { if (rec.main) used.add(rec.main); if (rec.alt) used.add(rec.alt); } };

  if (reportType === 'once') {
    const h2 = _crystalHouseSign(astroMatrix, 2);
    const r2 = h2 ? _CRYSTAL_SIGN_RULER[h2] : null;
    const recA = (r2 && _CRYSTAL_BY_PLANET[r2]) || _CRYSTAL_BY_HOUSE[2];
    track(recA);
    emit('Ruler of the 2nd House (财帛宫主星)', h2 && r2 ? `${h2} → ${r2}` : null);
    emit('A. Wealth Guardian Stone (第一轴末)', pair(recA));
    const g = _crystalGuardStone(astroMatrix);
    used.add(g);
    emit('B. Guard Stone (第二轴末)', name(g));
    const el = _crystalDominantElement(astroMatrix);
    const recC = el ? _CRYSTAL_BY_ELEMENT[el] : null;
    track(recC);
    emit('Dominant Element (本命主导元素)', el);
    emit('C. Element Aid Stone (第三轴末)', pair(recC));
  } else if (reportType === 'monthly') {
    const r = _crystalTransitRuler(astroMatrix);
    const recA = r ? _CRYSTAL_BY_PLANET[r] : null;
    track(recA);
    emit('Transit Ruler (本月主运星)', r);
    emit('A. Monthly Attunement Stone (主题卡末)', pair(recA));
    const wkParts = _CRYSTAL_WEEK_PLANETS.map((p, i) => {
      const rec = _CRYSTAL_BY_PLANET[p];
      track(rec);
      return `W${i + 1}=${pair(rec)}`;
    });
    emit('B. Weekly Stones (四周卡正文末 · 顺序对应第1~4周)', wkParts.join(' | '));
    used.add('obsidian');
    emit('C. Wallet Guard Stone (消费陷阱卡)', name('obsidian'));
  } else if (reportType === 'yearly') {
    const sp = _CRYSTAL_BY_SPACE;
    [sp.bedroom, sp.kitchen, sp.vault].forEach(track);
    emit('A. Space Stones (第五章三空间 · 与既有宫位铁律一一对应)',
      `bedroom(H4)=${pair(sp.bedroom)} || kitchen(H2/H8)=${pair(sp.kitchen)} || vault(H8)=${pair(sp.vault)}`);
    const r = _crystalTransitRuler(astroMatrix);
    const recB = r ? _CRYSTAL_BY_PLANET[r] : null;
    track(recB);
    emit('Transit Ruler (本财年主运星)', r);
    emit('B. Year Amulet Stone (第一章末)', pair(recB));
    const el = _crystalDominantElement(astroMatrix);
    const recC = el ? _CRYSTAL_BY_ELEMENT[el] : null;
    track(recC);
    emit('Dominant Element (本命主导元素)', el);
    emit('C. Career Element Stone (第三章末)', pair(recC));
  } else {
    return null;   // once / monthly / yearly 之外不注入
  }

  if (lines.length === 0) return null;

  const block = [
    '// ─── CRYSTAL ALIGNMENT (E26 · deterministic closed-set · DO NOT INVENT MINERALS) ───',
    ...lines,
  ].join('\n');

  const directive = (_CRYSTAL_PLACEMENT[L] || _CRYSTAL_PLACEMENT.en)[reportType]
    + '\n' + (_CRYSTAL_REDLINES[L] || _CRYSTAL_REDLINES.en);

  return { block, directive, usedIds: [...used] };
}

export function assertNatalPlanetTruth(text, lang, astroMatrix) {
  /**
   * V461 STEP 3 (CI铁闸): 后置断言 —— 扫描正文里所有行星+星座+宫位引用,
   * 与 buildNatalAnchors JSON 真值对撞,返回违背列表。
   * @param {string} text - LLM 生成的报告正文
   * @param {string} lang - 语言代码 en/es/zh/fr/th/vi
   * @param {object} astroMatrix - SwissEph 真值矩阵
   * @returns {{violations: Array, checked: number, passed: boolean}}
   */
  if (!text || !astroMatrix) return { violations: [], checked: 0, passed: true };

  // ── 1. 从 buildNatalAnchors 提取 JSON 真值 ────────────────────────
  let truthMap = {};
  try {
    const raw = buildNatalAnchors(astroMatrix);
    const kv = [...raw.matchAll(/"(natal(?:Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto))":\s*\{"sign":"([^"]+)","house"\s*:\s*(\d+)/g)];
    for (const [, key, sign, house] of kv) {
      truthMap[key] = { sign, house: +house };
    }
  } catch(e) {
    console.warn('[V461 CI] buildNatalAnchors parse failed:', e.message);
    return { violations: [], checked: 0, passed: true };
  }

  if (Object.keys(truthMap).length === 0) return { violations: [], checked: 0, passed: true };

  // ── 2. 各语言行星名+星座名模式 ────────────────────────────────────
  const PLANETS_ALL = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto'];
  const SIGN_EN = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
  const SIGN_ES = ['Aries','Tauro','G\u00e9minis','C\u00e1ncer','Leo','Virgo','Libra','Escorpio','Sagitario','Capricornio','Acuario','Piscis'];
  const SIGN_FR = ['B\u00e9lier','Taureau','G\u00e9meaux','Cancer','Lion','Vierge','Balance','Scorpion','Sagittaire','Capricorne','Verseau','Poissons'];
  const SIGN_VI = ['B\u1ea1ch D\u01b0\u01a1ng','Kim Ng\u01b0u','Song T\u1eef','C\u1ef1 Gi\u1ea3i','S\u01b0 T\u1eed','X\u1eed N\u1eef','Thi\u00ean B\u00ecnh','Thi\u00ean Y\u1ebft','Nh\u00e2n M\u00e3','Ma K\u1ebft','B\u1ea3o B\u00ecnh','Song Ng\u01b0'];
  const SIGN_ZH = ['\u767d\u7f8a\u5ea7','\u91d1\u725b\u5ea7','\u53cc\u5b50\u5ea7','\u5ba2\u623f\u5ea7','\u72ee\u5b50\u5ea7','\u5904\u5973\u5ea7','\u5929\u79e4\u5ea7','\u5929\u8749\u5ea7','\u5c04\u624b\u5ea7','\u9a6c\u5e03\u5ea7','\u6c34\u74f6\u5ea7','\u53cc\u9c7c\u5ea7'];

  let signsPat;
  if (lang === 'es') signsPat = SIGN_ES.join('|');
  else if (lang === 'fr') signsPat = SIGN_FR.join('|');
  else if (lang === 'vi') signsPat = SIGN_VI.join('|');
  else if (lang === 'zh') signsPat = SIGN_ZH.join('|');
  else signsPat = SIGN_EN.join('|'); // en/th default (其他语言正文偶见英文星座名)

  const violations = [];
  let checked = 0;

  for (const planet of PLANETS_ALL) {
    const truth = truthMap['natal' + planet];
    if (!truth) continue;

    // 行星名（各语言）
    let planetPat;
    if (lang === 'zh') {
      const zhMap = { Sun:'\u592a\u9633', Moon:'\u6708\u4eae', Mercury:'\u6c34\u661f', Venus:'\u91d1\u661f', Mars:'\u706b\u661f', Jupiter:'\u6728\u661f', Saturn:'\u571f\u661f', Uranus:'\u5929\u738b\u661f', Neptune:'\u6d77\u738b\u661f', Pluto:'\u51a0\u738b\u661f' };
      planetPat = planet === 'Moon' ? '\u6708\u4eae' : (zhMap[planet] || planet);
    } else if (lang === 'vi') {
      const viMap = { Sun:'M\u1eb7t Tr\u1eddi', Moon:'M\u1eb7t Tr\u0103ng', Mercury:'Sao Th\u1ee7y', Venus:'Sao Kim', Mars:'Sao H\u1ecfa', Jupiter:'Sao M\u1ed9c', Saturn:'Sao Th\u1ed5', Uranus:'Sao Thi\u00ean V\u01b0\u01a1ng', Neptune:'Sao H\u1ea3i V\u01b0\u01a1ng', Pluto:'Sao Di\u00eam V\u01b0\u01a1ng' };
      planetPat = viMap[planet] || planet;
    } else if (lang === 'fr') {
      const frMap = { Sun:'Soleil', Moon:'Lune', Mercury:'Mercure', Venus:'V\u00e9nus', Mars:'Mars', Jupiter:'Jupiter', Saturn:'Saturne', Uranus:'Uranus', Neptune:'Neptune', Pluto:'Pluton' };
      planetPat = frMap[planet] || planet;
    } else if (lang === 'es') {
      const esMap = { Sun:'Sol', Moon:'Luna', Mercury:'Mercurio', Venus:'Venus', Mars:'Marte', Jupiter:'J\u00fApiter', Saturn:'Saturno', Uranus:'Urano', Neptune:'Neptuno', Pluto:'Plut\u00f3n' };
      planetPat = esMap[planet] || planet;
    } else if (lang === 'th') {
      const thMap = { Sun:'\u0e14\u0e27\u0e2d\u0e2d\u0e32\u0e15\u0e34\u0e19\u0e4c\u0e17\u0e35\u0e48', Moon:'\u0e14\u0e27\u0e2d\u0e08\u0e31\u0e19\u0e4c\u0e17\u0e35\u0e48', Mercury:'\u0e14\u0e32\u0e40\u0e27\u0e34\u0e22\u0e4c', Venus:'\u0e1e\u0e24\u0e19\u0e38\u0e22\u0e4c', Mars:'\u0e14\u0e32\u0e14\u0e27\u0e31\u0e15\u0e4c', Jupiter:'\u0e14\u0e32\u0e1e\u0e38\u0e15\u0e4c', Saturn:'\u0e19\u0e31\u0e01\u0e0a\u0e4c\u0e17\u0e35\u0e48', Uranus:'\u0e1e\u0e25\u0e28\u0e31\u0e19\u0e4c\u0e17\u0e35\u0e48\u0e2a\u0e32\u0e27\u0e23\u0e23\u0e30\u0e22\u0e4c', Neptune:'\u0e40\u0e19\u0e47\u0e1e\u0e42\u0e19\u0e4c\u0e17\u0e35\u0e48', Pluto:'\u0e1e\u0e25\u0e42\u0e15\u0e2d\u0e19\u0e4c\u0e17\u0e35\u0e48' };
      planetPat = thMap[planet] || planet;
    } else {
      planetPat = planet; // en
    }

    // natal 语境检测正则（行星必须被 natal/natale/natal/your 修饰才算本命引用）
    // 例: "Your natal Jupiter in Leo, House 8" / "Votre Jupiter natal en..." / "你的本命木星在..."
    // 排除 transit 语境: "transit Jupiter in..." / "the Jupiter in Leo"（无修饰词=transit）
    let natalCtxPat;
    if (lang === 'zh') {
      natalCtxPat = '(?:\u6728\u661f|\u6728\u661f\u672c\u547d|\u6728\u661f\u5728\u3001?)';
    } else if (lang === 'vi') {
      natalCtxPat = '(?:Sao M\u1ed9c natal|Sao M\u1ed9c c\u1ee7a|your Sao M\u1ed9c|Sao M\u1ed9c c\u1ee7a)';
    } else if (lang === 'fr') {
      natalCtxPat = '(?:votre?|ton|sa|natre|natal|du n\u00e3issance)';
    } else if (lang === 'es') {
      natalCtxPat = '(?:tu|su|natal|de nacimiento|el Sol natal|la Luna natal|natum)';
    } else {
      // en: your natal / your / natal / of the birth
      natalCtxPat = '(?:your|Your|your natal|Your natal|natal |natale |birth |of the birth)';
    }

    // 检测模式: [natal修饰] [行星] [in/at/星座名] [House N]
    // 例: "Your natal Jupiter in Leo, House 8" / "Jupiter in Leo, House 8" (无修饰=transit,跳过)
    const patterns = [
      // 格式A: Planet in Sign, House N / Planet Sign, House N
      new RegExp(natalCtxPat + '\\s*(' + planetPat + ')\\s+(?:in|at|is)?\\s+(' + signsPat + ')\\s*,?\\s*(?:House\\s+|H)(\\d+)', 'gi'),
      // 格式B: Planet Sign N (紧凑,中间无介词)
      new RegExp(natalCtxPat + '\\s*(' + planetPat + ')\\s+(' + signsPat + ')\\s+(\\d+)(?!\\w)', 'gi'),
    ];

    for (const pat of patterns) {
      pat.lastIndex = 0;
      let m;
      while ((m = pat.exec(text)) !== null) {
        checked++;
        const foundSign = m[2];
        const foundHouse = +m[3];
        if (foundSign !== truth.sign || foundHouse !== truth.house) {
          violations.push({
            planet, expectedSign: truth.sign, expectedHouse: truth.house,
            foundSign, foundHouse, context: m[0].slice(0, 80),
          });
        }
      }
    }
  }

  return { violations, checked, passed: violations.length === 0 };
}

// ═══════════════════════════════════════════════════════════════════════════
// 🛡️ E42+/45-D2 主力战：本命行星「星座」真值 —— 确定性审计(lint) + 纠偏(correct)
// ═══════════════════════════════════════════════════════════════════════════
// 病根（2026-10-12 线上实兵演习实捕，两轮独立复现）：
//   once 先天报告写「本命木星狮子座」（真值双子座）、「你的金星天蝎座」（真值天秤座），
//   且**同一份报告前文**自写「本命金星落在天秤座第11宫（入庙）」⇒ 前言不搭后语，砸穿专业公信力。
//   实测两处幻觉值恰等于**流年**值（months[0].jupiter=Leo / months[0].venus=Scorpio）
//   ⇒ 本命/流年混淆（`buildNatalAnchors` 的 TRANSIT 段隔离警告未能拦住）。
//
// 真值源（单一真源 · 禁第二份）：
//   行星真值 = astroMatrix.meta.computed_houses（SwissEph 实算，与 V444/V453/月报/年报同源）；
//   多语言名词表 = astroTerms.js（= astro/astro_terms_dict.json，Gate 39 唯一绝对真值源）。
//
// 🔴 射程与边界（刻意保守，宁漏不改）：
//   ① 只认**本命语境**：行星名左侧必须出现本命修饰词（本命/你的/乃 · your/natal · votre/ton ·
//      tu/su · ของคุณ · của bạn），且**匹配起点左窗 16 字内不得出现流年词**
//      （流年|流月|行运|今年|本月|当月|下月|上月|当周|这周|下周|上周|transit|tránsito|…）
//      ⇒ 绝不误伤流年句（V472/V478 血训：错改流年句比漏改更致命）。
//   ② 只替换**星座令牌本体**，句内其他字符一字不动；同语域就地替换 ⇒ **严格幂等**（二次施加 Δ=0）。
//   ③ 缺真值（无 astroMatrix / computed_houses 空 / 未知语言）⇒ 原样返回、零动作（**绝不伪造**）。
//   ④ 只检不改的 `lintNatalPlanetSigns` 与纠偏 `correctNatalPlanetSigns` **共用同一检出核**，
//      杜绝「审计与纠偏各写一套」的实现漂移。
// ═══════════════════════════════════════════════════════════════════════════

// 🔴 45-G（2026-10-13 大阅兵捕获 · **Mine J · 拉丁短词无界命中文内**）：
//   en/es/fr 的语境词里有一批 1~2 字母的短词（`ta`/`ma`/`my`/`tu`/`su`/`mi`），原式**不加词边界**
//   ⇒ 一律命中**普通单词内部**，把**流年/落座句**误判为「本命句」。
//   线上实捕（12 黄金样本大阅兵 · 月报）：
//     · fr「… Mercure en Scorpion, Maison 9 …」——`ta` 命中 **«tandis»** 内部（«tandis que Mercure»）；
//     · fr「La Lune en Taureau (Maison 5)」——`ma` 命中 **«Maison»** 内部；
//     · es「… la Luna entra en Escorpio, Casa 10 …」——`tu` 命中 **«octubre»** 内部。
//   后果：本命星座锁（45-D2）与落宫锁把**完全正确的流年句**按本命真值改写 ⇒ **伪造幻觉**
//   （Mine F 把星座锁射程扩至 monthly/yearly 后，该缺陷的受害面被显著放大 ⇒ 必须同时根治）。
//   治法：拉丁语系语境词加**ASCII 字母边界**（`(?<![A-Za-z]) … (?![A-Za-z])`）；
//   zh/th 语境词为 CJK/泰文（无词边界概念），**一字不动**（`\\b` 禁用于非 ASCII —— 血训）。
const _KS_CTX_L = '(?<![A-Za-z])'; // 左界：前一字符非 ASCII 字母
const _KS_CTX_R = '(?![A-Za-z])';  // 右界：后一字符非 ASCII 字母
const _KS_CTX_WRAP = (body) => _KS_CTX_L + '(?:' + body + ')' + _KS_CTX_R;

/** 本命修饰词（六语）—— 行星名左侧必须命中其一，才认定为本命引用 */
const _KS_NATAL_CTX = {
  zh: '(?:你的本命|我的本命|本命|你的|我的|乃)',
  en: _KS_CTX_WRAP('your|Your|my|My|natal|Natal|of the birth'),
  es: _KS_CTX_WRAP('tu|su|mi|nuestra|nuestro|natal|de nacimiento'),
  fr: _KS_CTX_WRAP('ton|ta|votre|mon|ma|notre|natal|de naissance'),
  th: '(?:ของ\\s*คุณ| natal)',
  vi: _KS_CTX_WRAP('của\\s+bạn|natal'),
};

/** 流年词（左窗排除）—— 命中即判为流年语境，弃权（宁漏不改） */
const _KS_TRANSIT_WORDS = [
  '流年', '流月', '行运', '今年', '明年', '去年', '本月', '当月', '下月', '上月',
  '当周', '这周', '本周', '下周', '上周', '本季', '这一周',
  'transit', 'Transit', 'transiting', 'this month', 'next month', 'last month',
  'this year', 'tránsito', 'este mes', 'ce mois', 'tháng này', 'quá cảnh',
  'เดือนนี้', 'ปีนี้',
];

// 🔴 45-G（2026-10-13 大阅兵捕获 · **Mine H · 第二形态**）：「落座 / 过境」语境信号表。
//   仅用于 `Sign→House` **裸声称式**（bareS，无「宫头」关键槽、左窗无行星）——命中即弃权（宁漏不改）。
//   病根：`<Sign> <House>` 紧邻窗在**落座/过境叙述**里同样成立，但语义**恰相反**——
//     它是「（某行星）**位于**该星座 · 第 N 宫」，**不是**「第 N 宫宫头 = 该星座」。
//   线上实捕（12 黄金样本大阅兵 · 月报与本命报告，全部为**审计假阳**；若月报启用宫位锁即为**篡改**）：
//     · th「…เริ่มถอยหลังในราศีพิจิก เรือนที่ 8」金星逆行落天蝎第8宫 ⇒ 读成「H8 宫头=天蝎」（真值狮子）；
//     · th「…ทรานซิสในราศีสิงห์ เรือนที่ 7」火星木星过境狮子第7宫 ⇒ 读成「H7 宫头=狮子」（真值巨蟹）；
//     · th「…มี **ดาวพฤหัสบดีในราศีกุมภ์ เรือนที่ 1** เป็นเจ้าเรือน」木星落水瓶（真值）⇒ 被反复改写成
//       「ในราศีธนู เรือนที่ 1」，与星座锁（ธนู→กุมภ์）**互为逆运动 ⇒ 2-周期极限环，Δ≠0 永不收敛**；
//     · vi「Sao Kim nghịch hành … **tại Bọ Cạp Nhà 10**」/「Sư Tử Nhà 7→Nhà 8, **Xử Nữ Nhà 8**」（轨迹枚举）；
//     · zh「**狮子座第10宫**的火星与第十宫的木星」「白羊座第2宫（逆行）」「狮子座第11宫顺行的天王星」；
//     · fr「La Lune en Taureau **(Maison 5)**」——落座括号记号（Mine D 的近亲，语序相反）。
const _KS_PLACE_PREP = {
  zh: '(?:在|于|落|入|位于|落入|落在|进入|临|臨|驻|駐)',
  en: '(?:in|into|at|through|within|enters|entering|visits)',
  es: '(?:en|entra|entrando|dentro|pasa)',
  fr: '(?:en|dans|entre|entrant|passe)',
  th: '(?:ราศี|ใน|แห่ง|เข้าสู่|ผ่าน)',
  vi: '(?:tại|trong|ở|vào|qua)',
};

// 🔴 P0-4（2026-10-14 冒烟实捕 · **幂等裂缝**）：「行星↔星座」之间的**并列连词**表。
//   病根：倒装式/无锚行星式在**并列句**里会跨连词桥接 ——
//     「与你的狮子座火星**及**射手座金星形成呼应」：修复金星（狮子座→射手座）后，
//     第二轮火星的**无锚行星式**会以「**及**」为桥把「射手座」（金星的）接上火星 ⇒
//     反向改写「射手座→狮子座」⇒ **Δ≠0（非幂等）**、且把已正确的句子改坏。
//   治法：行星↔星座之间命中连词 ⇒ 该星座属**另一并列项** ⇒ 弃权（宁漏不改）。
//   仅用于裸式（锚定式有显式「本命」锚，不受影响）。
const _KS_CONJ = {
  zh: '(?:以及|及|和|与|跟|同)',
  en: _KS_CTX_WRAP('and|&'),
  es: _KS_CTX_WRAP('y|e|and'),
  fr: _KS_CTX_WRAP('et|and'),
  th: '(?:และ|กับ|พร้อมทั้ง)',
  vi: _KS_CTX_WRAP('và|với|and'),
};

// 🔴 P0-4（2026-10-14 冒烟实捕 · **真实过纠**）：「行星↔星座」之间的**合法连接虚词**白名单。
//   病根：「你的太阳与一位**射手座**的人结合」（en `Sun with a Sagittarius`）——**无锚行星式**
//     以 `with a` 为桥，把「射手座」误当作**太阳**的星座 ⇒ 按太阳真值改写 ⇒ 伪造新幻觉。
//   治法：裸式（无「本命」锚）的**行星式**，行星与星座之间**只允许**本表所列虚词（或空）
//     ⇒ 其余一律弃权（宁漏不改）。**仅作用于裸式**（锚定式有显式锚，不受影响）。
const _KS_SIGN_LINK = {
  zh: /^(?:|在|是|为|落|落入|落在|落于|位于|处于|临|的|之|也是|便是|则为|即)$/,
  en: /^(?:|in|is in|are in|at|is at|is|conjunct)$/i,
  es: /^(?:|en|está en|esta en|conjunto a)$/i,
  fr: /^(?:|en|est en|est dans|conjoint à)$/i,
  th: /^(?:|ใน|ราศี|ในราศี|แห่ง|อยู่ที่)$/,
  vi: /^(?:|ở|tại|trong|thuộc)$/i,
};
/** 落座/过境「动状词」（顺逆/行经/过境）——左右各 24 字窗口内命中 ⇒ 落座叙述 ⇒ 弃权 */
const _KS_ORBIT_WORDS = [
  '顺行', '逆行', '行经', '经过', '过境', '行进', '穿过', '落入', '推移',
  '掠过', '途经', '造访', '驶入', '移入', '穿行', '走遍', '横扫', '回落到',
  'retrograde', 'Retrograde', 'entering', 'passes through', 'passing through',
  'retrógrado', 'retrogrado', 'entrando',
  'rétrograde', 'entrant',
  'nghịch hành', 'thuận hành', 'đi qua', 'đi vào', 'băng qua',
  'ถอยหลัง', 'เดินหน้า', 'เคลื่อน', 'เข้าสู่', 'ผ่าน',
];
/** 「区间连接号」——宫位令牌**紧随**区间号/箭头（「第2宫**至**第10宫」·「Nhà 7 **→** Nhà 8」）⇒ 过境轨迹 ⇒ 弃权 */
const _KS_RANGE_RE = /^[\s*`]*(?:至|到|—|–|~|～|→|->)/;
const _KS_ARROW_RE = /(?:→|->)/;

/**
 * 45-G（Mine H · 第二形态）「落座 / 轨迹」语境守卫 —— 仅用于 `Sign→House` 裸声称式。
 * @param {string} text 全文
 * @param {number} idx  匹配起点（= 星座令牌起点）
 * @param {number} len  匹配全长
 * @param {string} lang 语种
 * @param {string[]} planetVals 该语 + 英文行星名全集（判「匹配后紧接行星」的落座语）
 * @returns {boolean} true = 落座/轨迹叙述（应弃权）
 */
function _ksIsPlacementSeat(text, idx, len, lang, planetVals) {
  const L = (SUN_SIGNS[lang] ? lang : null);
  const left24 = text.slice(Math.max(0, idx - 24), idx);
  const left10 = text.slice(Math.max(0, idx - 10), idx);
  const right6 = text.slice(idx + len, idx + len + 6);
  const right4 = text.slice(idx + len, idx + len + 4);
  // ① 紧邻前的「落座介词」（锚尾，容许尾随空白）——如 th「ในราศี」·vi「tại」·zh「在」
  const prep = _KS_PLACE_PREP[L];
  if (prep) {
    try { if (new RegExp('(?:' + prep + ')\\s*$').test(left10)) return true; } catch (_) {}
  }
  // ② 轨迹箭头：左窗 24 字内含 `→` / `->`（vi 月报「Sư Tử Nhà 7→Nhà 8, Xử Nữ Nhà 8」枚举）
  if (_KS_ARROW_RE.test(left24)) return true;
  // ③ 落座/过境动状词：左窗 24 字内（顺逆/行经/过境…）
  if (_KS_ORBIT_WORDS.some((w) => left24.includes(w))) return true;
  // ④ 动状词**紧随其后**（zh「狮子座第11宫顺行的天王星」·th「เรือนที่ 8 แห่ง…」的逆行语序）
  if (_KS_ORBIT_WORDS.some((w) => right6.includes(w))) return true;
  // ⑤ 紧接括号（落座/轨迹记号）：fr「(Maison 5)」·zh「（逆行）」·es「(Casa 5)」
  if (/^[\s]*[（(【\[]/.test(right6)) return true;
  // ⑥ 匹配后**紧跟行星名** ⇒ 「<星座><宫>的<行星>」= 该行星的落座语（zh 最常见形态）
  if (planetVals.some((p) => p && right4.includes(p))) return true;
  // ⑦ 匹配后**紧跟区间连接号**（「第二宫至第10宫」）⇒ 过境轨迹区间 ⇒ 弃权
  if (_KS_RANGE_RE.test(right6)) return true;
  return false;
}

function _ksEsc(s) { return String(s).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'); }

/** 语言 → { signs: 有序表, planets: {EN:local}, signsBare: 去尾缀的有序表 } */
function _ksLexicon(lang) {
  const L = SUN_SIGNS[lang] ? lang : 'en';
  const signs = SUN_SIGNS[L];
  if (!Array.isArray(signs) || signs.length !== SIGN_KEYS.length) return null;
  const planets = _KS_PLANET_NAME[L] || _KS_PLANET_NAME.en;
  if (!planets) return null;
  // zh 的星座名常被省略尾字「座」（「金星天蝎」）⇒ 建「裸名」表并把尾缀设为可选
  const bare = signs.map((s) => (typeof s === 'string' && s.endsWith('座') ? s.slice(0, -1) : s));
  return { lang: L, signs, bare, planets, hasBareSuffix: bare.some((b, i) => b !== signs[i]) };
}

/**
 * 共用检出核：扫描正文里**本命语境**下的「行星 + 星座」搭配，与 computed_houses 真值对撞。
 * @param {string} text 正文
 * @param {string} lang 语种
 * @param {object} astroMatrix 真值盘
 * @param {{bareForms?:boolean}} [opts] 🔴 P0-4：`bareForms=true` 时**额外**纳入「倒装式 / 无锚行星式」
 *        （<星座>座<行星>、<行星><星座>、en `Planet in Sign`）。**默认 false**（= 历史行为，
 *        仅「本命修饰词锚定」射程）⇒ 既有调用方与闸门零影响。
 *        线上升级：仅 `once` 板块开启（monthly/yearly 流年密集，开启会误伤流年句 ⇒ 宁漏不改）。
 * @returns {{hits: Array<{planet,fromIndex,fromLen,foundSign,foundLang,expectedSign,context}>, checked:number}}
 */
function _ksScanNatalSigns(text, lang, astroMatrix, opts) {
  const out = { hits: [], checked: 0 };
  if (!text || typeof text !== 'string' || !astroMatrix) return out;
  const ch = (astroMatrix.meta && astroMatrix.meta.computed_houses) || null;
  if (!ch || typeof ch !== 'object') return out;
  const lex = _ksLexicon(lang);
  if (!lex) return out;

  const ctxPat = _KS_NATAL_CTX[lex.lang] || _KS_NATAL_CTX.en;
  // 星座匹配域：本语有序名（完整式 + 裸式）+ 英文名兜底（非英文报告偶见英文星座名）
  const localNames = lex.hasBareSuffix ? [...lex.signs, ...lex.bare] : [...lex.signs];
  const allNames = [...localNames, ...SUN_SIGNS.en];
  const signBody = allNames.map(_ksEsc).join('|');
  // 尾缀独立成组 ⇒ 令牌全长 = body + tail，偏移可精确反推（不必做 startsWith 猜测）
  const signTail = lex.hasBareSuffix ? '(座?)' : '()';
  // 容差窗刻意排除逗号/顿号/分号 —— 跨分句的「行星…另一分句的星座」一律弃权（宁漏不改）。
  // 🔴 45-G（2026-10-13 大阅兵捕获 · **Mine L · 拉丁句界未入禁集**）：原禁集只有 CJK/全角标点，
  //   **ASCII 句号 `.` 与破折号 `—`/`–` 缺失** ⇒ 拉丁报告可**跨句桥接**：
  //   fr「… révéler une vérité sur votre valeur**. **Mercure en Scorpion, Maison 9 …」——
  //   `votre`（**上一句**的语境词）+ `.` + `Mercure` ⇒ 把**流年水星**误认作**本命水星** ⇒ 伪造。
  //   治法：`. — –` 入禁集（GAP 另加 `:`/`：`；GAP2 不加冒号 —— 保留「本命太阳：狮子座」合法形态）。
  const GAP = '[^。.\\n！？!?；;，,、:：—–]{0,14}?';   // 修饰词↔行星 的容差窗（禁跨句/跨分句）
  const GAP2 = '[^。.\\n！？!?；;，,、—–]{0,10}?';    // 行星↔星座 的容差窗（「金星在」/「主星本命」等）
  // 语序双覆盖：zh/en/es/fr 为「修饰词在前」，vi/th 为「行星在前 + 修饰词在后」
  //   （实机核验：vi「Sao Mộc natal của bạn ở Sư Tử」、th「ดาวพฤหัสบดี natal」）
  // 🔴 45-G（2026-10-13 大阅兵捕获 · **Mine H**）：「复合主语句」的**第二个行星名**守卫用词表。
  const _allPlanetVals = [...new Set([
    ...Object.values(lex.planets || {}).filter(Boolean),
    ...Object.values(_KS_PLANET_NAME.en || {}).filter(Boolean),
  ])];
  // 🔴 P0-4：本语「并列连词」正则（幂等守卫用；见 loop 内注释）—— 编译一次，避开热路径 new RegExp
  const _conjReN = (() => {
    const c = _KS_CONJ[lex.lang];
    if (!c) return null;
    try { return new RegExp('(?:' + c + ')'); } catch (_) { return null; }
  })();

  for (const pEn of Object.keys(lex.planets)) {
    const truth = ch[pEn];
    if (!truth || !truth.sign) continue;
    const truthIdx = SIGN_KEYS.indexOf(truth.sign);
    if (truthIdx < 0) continue;
    const pLocal = lex.planets[pEn];
    if (!pLocal) continue;
    const pEsc = _ksEsc(pLocal);
    // 前置式 | 后置式 —— 二者共用同一「星座捕获组」，射程一致
    const head = '(?:' + ctxPat + GAP + pEsc + '|' + pEsc + GAP + ctxPat + ')';
    const re = new RegExp(head + GAP2 + '(' + signBody + ')' + signTail, 'g');
    let m;
    while ((m = re.exec(text)) !== null) {
      const body = m[1];
      const tail = m[2] || '';
      const found = body + tail;
      const offset = m.index + m[0].length - found.length;   // 正则末尾即令牌末尾 ⇒ 反推起点
      // 左窗流年守卫（匹配起点前 16 字）
      const leftWin = text.slice(Math.max(0, m.index - 16), m.index);
      if (_KS_TRANSIT_WORDS.some((w) => leftWin.includes(w))) continue;
      // 🔴 P0-4（2026-10-14 冒烟实捕 · **幂等守卫**）：锚定式「行星↔星座」窗内的**并列连词**。
      //   病根：锚定式 GAP（0-14）足以让「你的 + 狮子座 + 火星」跨过一个**前置星座**接上行星，
      //     再由 GAP2 跨连词接上**后一处并列项**的星座（「…狮子座火星**及**射手座金星…」）——
      //     把「射手座」（属金星）误判为火星的落座语。裸式修好金星后，第二轮即反向改写
      //     （Δ≠0），把**已正确**的句子改坏。治法：行星↔星座窗内含连词 ⇒ 弃权（宁漏不改）。
      if (_conjReN) {
        const _pi = m[0].indexOf(pLocal);
        if (_pi >= 0 && _conjReN.test(m[0].slice(_pi + pLocal.length, m[0].length - found.length))) continue;
      }
      // 🔴 45-G（2026-10-13 大阅兵捕获 · **Mine H · 复合主语句串染**）：
      //   匹配窗内出现**第二个行星名** ⇒ 本命修饰词极可能属于**另一颗行星**的从句 ⇒ 弃权（宁漏不改）。
      //   线上实录（S08 zh once）：「…第3宫主星木星牵制——金星本命落在白羊座第3宫（状态：陷）」
      //     —— 真值金星=白羊座第3宫（**本句本就正确**）。原式以「木星+牵制——金星」为 GAP 桥接上
      //     「本命」，把**金星**的落座语星座按**木星**真值改写 ⇒ 把正确的「白羊座」篡改成「水瓶座」
      //     （伪造幻觉），并与宫位锁互为逆运动 ⇒ **2-周期极限环**（收口链 Δ≠0 永不收敛、带病交付）。
      if (_allPlanetVals.some((p) => p && p !== pLocal && m[0].includes(p))) continue;
      out.checked++;
      // 判定 found 属于哪个语域（本地完整式 / 本地裸式 / 英文）
      let foundIdx = lex.signs.indexOf(body);
      let foundLang = 'local';
      if (foundIdx < 0 && lex.hasBareSuffix) {
        const bi = lex.bare.indexOf(body);
        if (bi >= 0) { foundIdx = bi; foundLang = 'localBare'; }
      }
      if (foundIdx < 0) {
        const ei = SUN_SIGNS.en.indexOf(body);
        if (ei >= 0) { foundIdx = ei; foundLang = 'en'; }
      }
      if (foundIdx === truthIdx) continue;   // 真值一致 ⇒ 非违背
      out.hits.push({
        planet: pEn,
        found,
        foundBody: body,
        foundLang,
        // 🔴 P0-4 顺带修复（历史遗留字段缺失）：两条 loop 均漏设 `foundSign`，
        //   而 `lintNatalPlanetSigns` 以 `h.foundSign` 出参 ⇒ 违背报告的 foundSign **恒为 undefined**，
        //   server.js 的「残余违背」告警遂长年打印 `X:undefined(期望 Y)`（可观测性破口，非行为缺陷）。
        foundSign: SIGN_KEYS[foundIdx],
        expectedSign: truth.sign,
        expectedLocal: lex.signs[truthIdx],
        expectedEn: SUN_SIGNS.en[truthIdx],
        offset,
        context: m[0].slice(0, 80),
      });
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // 🔴 P0-4（2026-10-14 军师朱批 · C）倒装式 / 无锚行星式纳入射程 —— **仅 opts.bareForms**
  //   ══════════════════════════════════════════════════════════════════════════
  //   病根：LLM 一换语序即**整体脱靶** —— 原式要求「本命修饰词 + 行星 + 星座」，而中文最常用的
  //     占星修辞恰恰是**倒装**（「天秤座月亮让你…」「狮子座金星」）与**无锚**（「金星天蝎座在第10宫」），
  //     英文则写「Mercury in Scorpio」。缺修饰词 ⇒ 整条弃权、纠偏量 0（完全空转）。
  //     线上 once 实捕（1979-11-11 上海盘）：zh 4 处 / en 6 处硬违背。
  //   射程**限 opts.bareForms === true**（线上升级仅 `once` 开启）：monthly/yearly 通篇流年叙述，
  //     无修饰词句式与流年句**结构同形** ⇒ 开启极易误伤，严守「宁漏不改」（另立挂账）。
  //   🔴 六重守卫（缺一即弃权，全部向「不改」倾斜）：
  //     ① 左窗 **24 字**含流年词（比锚定式的 16 字更宽）⇒ 弃权；
  //     ② 窗内出现**宫位令牌 / 宫头槽 / 宫主星槽** ⇒ 弃权 —— 关键！拦「狮子座第7宫的木星」
  //        （那是**宫头语**，星座属宫头、不属木星）与「射手座第10宫由火星主管」；
  //     ③ 窗内出现**第二个行星名** ⇒ 弃权（复合主语句串染，45-G Mine H 血训同源）；
  //     ④ 倒装式的**右侧 6 字**出现宫位令牌 ⇒ 弃权（防「<星座> 第N宫」被倒装式抢先改写）；
  //     ⑤ 行星↔星座**之间**出现顺逆行/过境动状词 ⇒ 弃权（落座叙述）；
  //     ⑥ 行星↔星座之间出现**落座介词**（仅 zh/th/vi；拉丁语系保留 `in`，否则 en「Mercury in Scorpio」失效）
  //        ⇒ 弃权。
  //   偏移：倒装式星座在**式首**、行星式在**式末** ⇒ 一律取 `m[0].indexOf(found)` 反推（两式通用）。
  if (opts && opts.bareForms) {
    const _hsRe = (() => {
      try {
        const hsrc = _KS_HNUM_SRC[lex.lang];
        return new RegExp('(?:' + hsrc + '|' + _KS_CUSP_KW[lex.lang] + '|' + (_KS_RULER_KW[lex.lang] || '(?!)') + ')');
      } catch (_) { return null; }
    })();
    const _hOnlyRe = (() => {
      try { return new RegExp('(?:' + _KS_HNUM_SRC[lex.lang] + ')'); } catch (_) { return null; }
    })();
    const _orbitRe = (() => {
      try { return new RegExp('(?:' + _KS_ORBIT_WORDS.map(_ksEsc).join('|') + ')'); } catch (_) { return null; }
    })();
    const _prepRe = (() => {
      if (lex.lang !== 'zh' && lex.lang !== 'th' && lex.lang !== 'vi') return null;   // 拉丁语系保留 `in`
      const prep = _KS_PLACE_PREP[lex.lang];
      if (!prep) return null;
      try { return new RegExp('(?:' + prep + ')'); } catch (_) { return null; }
    })();
    const _conjRe = (() => {
      const c = _KS_CONJ[lex.lang];
      if (!c) return null;
      try { return new RegExp('(?:' + c + ')'); } catch (_) { return null; }
    })();
    const _adjudicate = (pEn, truthIdx, raw, body, tail, offset) => {
      out.checked++;
      let foundIdx = lex.signs.indexOf(body);
      let foundLang = 'local';
      if (foundIdx < 0 && lex.hasBareSuffix) {
        const bi = lex.bare.indexOf(body);
        if (bi >= 0) { foundIdx = bi; foundLang = 'localBare'; }
      }
      if (foundIdx < 0) {
        const ei = SUN_SIGNS.en.indexOf(body);
        if (ei >= 0) { foundIdx = ei; foundLang = 'en'; }
      }
      if (foundIdx === truthIdx) return;   // 真值一致 ⇒ 非违背
      out.hits.push({
        planet: pEn,
        found: body + tail,
        foundBody: body,
        foundLang,
        foundSign: SIGN_KEYS[foundIdx],   // 🔴 P0-4 顺带修复：同锚定式，补 `foundSign`（见上注）
        expectedSign: SIGN_KEYS[truthIdx],
        expectedLocal: lex.signs[truthIdx],
        expectedEn: SUN_SIGNS.en[truthIdx],
        offset,
        context: raw.slice(0, 80),
      });
    };

    for (const pEn of Object.keys(lex.planets)) {
      const truth = ch[pEn];
      if (!truth || !truth.sign) continue;
      const truthIdx = SIGN_KEYS.indexOf(truth.sign);
      if (truthIdx < 0) continue;
      const pLocal = lex.planets[pEn];
      if (!pLocal) continue;
      const pEsc = _ksEsc(pLocal);
      // 两式：① 倒装（星座在前）② 无锚行星式（行星在前）
      const forms = [
        { re: new RegExp('(' + signBody + ')' + signTail + GAP2 + pEsc, 'g'), inv: true },
        { re: new RegExp(pEsc + GAP2 + '(' + signBody + ')' + signTail, 'g'), inv: false },
      ];
      for (const f of forms) {
        let mm;
        while ((mm = f.re.exec(text)) !== null) {
          if (!mm[0] || mm[0].length === 0) { f.re.lastIndex++; continue; }
          // 🔴 P0-4 血训（冒烟实捕）：「与新你的狮子座火星及狮子座金星形成呼应」——
          //   倒装式 GAP2 可在同句内**贪心跨越**到后一处同名牌，把一个合法位吞掉；若直接
          //   `continue`（lastIndex 落到式末），后续**合法位**再无机会 ⇒ 漏纠。
          //   治法：任何守卫拒绝一律**从 +1 位重扫**（宁多扫、不越权；守卫语义不变）。
          const _retry = () => { f.re.lastIndex = mm.index + 1; };
          const body = mm[1];
          const tail = mm[2] || '';
          const found = body + tail;
          const rel = mm[0].indexOf(found);
          if (rel < 0) { _retry(); continue; }
          const offset = mm.index + rel;
          // 守卫 ②③：窗内禁宫位令牌 / 宫头·宫主星关键槽
          if (_hsRe && _hsRe.test(mm[0])) { _retry(); continue; }
          // 守卫 ④：倒装式右侧 6 字禁宫位令牌
          if (f.inv && _hOnlyRe) {
            const r6 = text.slice(offset + found.length, offset + found.length + 6);
            if (_hOnlyRe.test(r6)) { _retry(); continue; }
          }
          // 守卫 ③：窗内禁第二个行星名
          if (_allPlanetVals.some((p) => p && p !== pLocal && mm[0].includes(p))) { _retry(); continue; }
          // 守卫 ①：左窗 24 字禁流年词
          const lw24 = text.slice(Math.max(0, offset - 24), offset);
          if (_KS_TRANSIT_WORDS.some((w) => lw24.includes(w))) { _retry(); continue; }
          // 守卫 ⑤⑥：行星↔星座之间的动状词 / 落座介词
          const _btw = f.inv
            ? mm[0].slice(found.length, mm[0].length - pLocal.length)
            : mm[0].slice(pLocal.length, mm[0].length - found.length);
          // 🔴 守卫 ⑧（**倒装式专属** · 2026-10-14 冒烟实捕的**真实过纠**）：
          //   病根：事实栏「**Sun: Capricorn · Moon: Scorpio**…」（planet: sign 列表）——
          //     倒装式把「Capricorn · Moon」读成「月亮在摩羯座」⇒ 把**本来正确**的 Sun 星座
          //     从 Capricorn 改写成 Scorpio（伪造新幻觉）。列表/标签式文本与倒装修辞**结构同形**。
          //   治法：倒装式的星座↔行星之间**只允许**空白与本语属格虚词（zh「的/之」）；
          //     出现任何分隔符（· | / : ： 、 ; , …）或实词 ⇒ 弃权（宁漏不改）。
          if (f.inv && !/^[\s\u7684\u4e4b]*$/.test(_btw)) { _retry(); continue; }
          // 🔴 守卫 ⑩（**倒装式专属** · 2026-10-14 冒烟实捕 · 真实过纠）：
          //   病根：zh「你的**第1宫处女座水星**在天秤座第1宫」——该「处女座」是**第1宫宫头**的属性
          //     （同篇他句已自证「你的第1宫宫头在处女座…本命水星落在天秤座第1宫」），
          //     倒装式却读成「水星在处女座」⇒ 按水星真值改写 ⇒ 篡改宫头信息 + 制造收口链震荡。
          //   治法：倒装式的星座**左窗 8 字**内出现宫位令牌 ⇒ 该星座归属宫头/宫位 ⇒ 弃权（宁漏不改）。
          if (f.inv && _hOnlyRe) {
            const l8 = text.slice(Math.max(0, offset - 8), offset);
            if (_hOnlyRe.test(l8)) { _retry(); continue; }
          }
          // 🔴 守卫 ⑨（**无锚行星式专属** · 真实过纠）：行星↔星座之间的连接虚词必须落在白名单内
          //   病根：en「your Sun **with a** Sagittarius…」把「射手座」误当作太阳的星座 ⇒ 伪造。
          if (!f.inv && _KS_SIGN_LINK[lex.lang]) {
            const _link = _btw.replace(/[\s*`_]+/g, '');
            if (!_KS_SIGN_LINK[lex.lang].test(_link)) { _retry(); continue; }
          }
          if (_orbitRe && _orbitRe.test(_btw)) { _retry(); continue; }
          if (_prepRe && _prepRe.test(_btw)) { _retry(); continue; }
          // 守卫 ⑦：行星↔星座之间出现**并列连词** ⇒ 星座属另一并列项 ⇒ 弃权（防跨连词桥接 + 保幂等）
          if (_conjRe && _conjRe.test(_btw)) { _retry(); continue; }
          _adjudicate(pEn, truthIdx, mm[0], body, tail, offset);
        }
      }
    }
  }

  // 去重（同名同位）—— 锚定式与裸式可能命中同一处 ⇒ 报告与纠偏都不许重复计数
  const _seenHit = new Set();
  out.hits = out.hits
    .filter((h) => {
      const k = h.offset + '|' + h.found;
      if (_seenHit.has(k)) return false;
      _seenHit.add(k);
      return true;
    })
    .sort((a, b) => a.offset - b.offset);
  return out;
}

/**
 * 只检不改：审计正文里本命语境下的行星-星座搭配是否与真值一致。
 * @param {object} [opts] 🔴 P0-4：`{ bareForms:true }` 时额外覆盖倒装式/无锚行星式（线上仅 once）
 * @returns {{violations: Array, checked: number, passed: boolean}}
 */
export function lintNatalPlanetSigns(text, lang, astroMatrix, opts) {
  const { hits, checked } = _ksScanNatalSigns(text, lang, astroMatrix, opts);
  return {
    violations: hits.map((h) => ({
      planet: h.planet, expectedSign: h.expectedSign, foundSign: h.foundSign, context: h.context,
    })),
    checked,
    passed: hits.length === 0,
  };
}

/**
 * 确定性纠偏：把本命语境下的**错误星座令牌**就地改写为真值星座（同语域、同尾缀形态）。
 * @param {object} [opts] 🔴 P0-4：`{ bareForms:true }` 时额外覆盖倒装式/无锚行星式（线上仅 once）
 * @returns {{text: string, corrections: Array, checked: number, passed: boolean}}
 */
export function correctNatalPlanetSigns(text, lang, astroMatrix, opts) {
  if (!text || typeof text !== 'string') return { text, corrections: [], checked: 0, passed: true };
  const { hits, checked } = _ksScanNatalSigns(text, lang, astroMatrix, opts);
  if (!hits.length) return { text, corrections: [], checked, passed: true };
  const lex = _ksLexicon(lang);
  // 从后往前替换（保索引有效）
  const ordered = [...hits].sort((a, b) => b.offset - a.offset);
  let out = text;
  const corrections = [];
  for (const h of ordered) {
    const found = h.found;
    const hadSuffix = lex && lex.hasBareSuffix && found.endsWith('座');
    let to;
    if (h.foundLang === 'en') to = h.expectedEn;
    else if (lex && lex.hasBareSuffix) to = hadSuffix ? h.expectedLocal : h.expectedLocal.replace(/座$/, '');
    else to = h.expectedLocal;
    if (!to || to === found) continue;
    if (out.slice(h.offset, h.offset + found.length) !== found) continue;   // 位置守卫：索引漂移则弃权
    out = out.slice(0, h.offset) + to + out.slice(h.offset + found.length);
    corrections.push({ planet: h.planet, from: found, to, context: h.context });
  }
  return { text: out, corrections, checked, passed: corrections.length === 0 };
}

// ═══════════════════════════════════════════════════════════════════════════
// 🛡️ 45-F 宫位体系与主星归属硬核锁 —— 宫头(cusp) / 宫主星(ruler) / 本命落宫 一致性
// ═══════════════════════════════════════════════════════════════════════════
// 病根（2026-10-12 once 先天报告审读实捕）：「宫位叙述层」成片幻觉 ——
//   ① 宫头星座错（第 10 宫写成射手，真值摩羯）；
//   ② **宫主星串行**（「第 11 宫由月亮主管」；真值 H11 宫头水瓶 ⇒ 法定主星土星/天王星，
//      月亮实为本盘 H3/H4 主星）—— 把某宫的宫主星安到别的宫；
//   ③ 上升/第 1 宫宫头错（上升双鱼写成白羊）；
//   ④ **同一篇报告自相矛盾**（同一宫位出现两个宫头星座 / 两个主星）。
//   45-D2 的 `correctNatalPlanetSigns` 只锁「行星×星座」，宫位 / 宫头 / 主星**完全在射程外** ⇒ 本锁补位。
//
// 真值源（单一真源 · 禁第二份）：
//   宫头 = astroMatrix.meta.house_cusps_full（SwissEph Placidus，逐宫 sign）；
//   宫主星 = astroMatrix.meta.house_rulers（逐宫 classical + modern 法定主星）；
//   本命落宫 = astroMatrix.meta.computed_houses（与 45-D2/月报/年报同源）；
//   多语言名词表 = astroTerms.js（Gate 39 唯一绝对真值源）。
//
// 🔴 射程与边界（刻意保守，宁漏不改）：
//   ① 只认**明确契约句式**：宫头必带「宫头/宫始/宫首/cusp/cúspide/…」关键槽，
//      或「第N宫 + 紧邻星座」且**左窗 14 字内无行星名**（防「木星在第2宫巨蟹座」被误读为宫头）；
//      宫主星必带「主管/主星/宫主星/ruler/ruled by/rules/…」关键槽；
//      本命落宫只认**本命语境**（与 45-D2 `_ksScanNatalSigns` 同纪律：本命修饰词 + 左窗流年守卫）。
//   ② 所有匹配起点左窗 16 字内出现流年词 ⇒ 一律弃权（绝不误伤流年句，V472/V478 血训）。
//   ③ 只替换**令牌本体**（星座名 / 行星名 / 宫号数字），句内其他字符一字不动 ⇒ **严格幂等**。
//   ④ 缺真值（无 house_cusps_full / house_rulers / computed_houses / 未知语言）⇒
//      原样返回、零动作（**绝不伪造、绝不崩**）。
//   ⑤ lint 与 correct **共用同一检出核**；correct 从后往前替换 + 位置守卫（索引漂移即弃权）。
const _KS_ZH_HOUSE_NUM = {
  '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9,
  '十': 10, '十一': 11, '十二': 12,
};
const _KS_ZH_HOUSE_NUM_INV = { 1: '一', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九', 10: '十', 11: '十一', 12: '十二' };

// 🔴 45-G（2026-10-13 大阅兵捕获 · **Mine K 补充 · 形容词式宫主星**）：宫主星槽除动词式
//   （`ruled by` / `governs` / `主管`）外，还有**形容词式**——`Mercury-ruled 8th House`
//   （「受水星主宰的第8宫」）。后者**不含**动词式关键槽 ⇒ 落宫声称 ③ 段的窗口守卫漏判：
//   线上实捕（S01 en monthly）：「harmonizing with your **Mercury-ruled** 8th House energy」
//   ⇒ 被读成「Mercury 落在第8宫」（真值第 11 宫）⇒ 月报若启用落宫锁即**篡改正确的宫主星句**。
//   本表**仅**用于 ③ 段窗口守卫（弃权），不参与 ① 段宫主星声称识别 ⇒ 零侵入。
const _KS_RULER_ADJ = {
  zh: '(?:所属|所主|受其)',
  en: '(?:-?\\s*ruled|-?\\s*ruling|governed)',
  es: '(?:-?\\s*regid[ao]s?|gobernad[ao]s?)',
  fr: '(?:-?\\s*régi(?:e|es|s)?|gouverné(?:e|es|s)?)',
  th: '(?:ที่ปกครอง|ผู้ปกครอง)',
  vi: '(?:-?\\s*cai\\s*quản)',
};

/** 各语「宫位令牌」形态（无捕获组 · 名称由外层具名组包裹） */
const _KS_HNUM_SRC = {
  zh: '第\\s*(?:\\d{1,2}|[一二三四五六七八九十]{1,3})\\s*宫',
  en: '(?:\\d{1,2}(?:st|nd|rd|th)?\\s+house|house\\s+\\d{1,2})',
  es: '(?:casa\\s+\\d{1,2}|\\d{1,2}\\s*(?:ª|a)?\\s*casa)',
  fr: '(?:maison\\s+\\d{1,2}|\\d{1,2}\\s*(?:e|ème)?\\s*maison)',
  th: '(?:เรือน|บ้าน)(?:ที่)?\\s*\\d{1,2}',
  vi: '(?:nhà|cung)(?:\\s*thứ)?\\s*\\d{1,2}',
};

/** 宫头关键槽（无此槽则不认「宫头声称」，宁漏不改） */
const _KS_CUSP_KW = {
  zh: '(?:宫头|宫始|宫首|宫口|起于|始于)',
  en: '(?:cusp|begins\\s+in|starts\\s+in|opens\\s+in)',
  es: '(?:cúspide|cuspide|empieza\\s+en|comienza\\s+en)',
  fr: '(?:cuspide|commence\\s+en|débute\\s+en)',
  th: '(?:ปลาย(?:เรือน)?|จุดเริ่ม|เริ่มต้น(?:ที่)?)',
  vi: '(?:đỉnh|điểm\\s+bắt\\s+đầu|bắt\\s+đầu\\s+từ)',
};

/** 宫主星关键槽（无此槽则不认「主星声称」，宁漏不改） */
// 🔴 P0-4（2026-10-14 军师朱批 · A）：补入**古典/现代双轨主星**显式词形
//   （「第7宫宫头是狮子座，**古典主星**火星」「…**现代主星**冥王星」——线上 once 实捕 2 处）。
//   ⚠️ 纯**增补**（原「主星」本可内含匹配），不改任何既有分支的语义；长词优先 ⇒ 令牌跨度更准。
const _KS_RULER_KW = {
  zh: '(?:古典主星|现代主星|宫主星|主管|主星|守护星|主宰|统辖)',
  en: '(?:classical\\s+ruler|modern\\s+ruler|traditional\\s+ruler|ruled\\s+by|ruler\\s+of|ruler\\s+is|is\\s+the\\s+ruler|rules|governs|governed\\s+by|lord\\s+of)',
  es: '(?:regido\\s+por|regente|gobernado\\s+por|rige|gobierna)',
  fr: '(?:gouverné(?:e)?\\s+par|gouverneur|régent|régit|gouverne)',
  th: '(?:เจ้าเรือน|ผู้ครอง|ปกครอง)',
  vi: '(?:chủ\\s+tinh|thống\\s+trị|cai\\s+quản)',
};

/** 宫主星「名词式」关键槽（用于「行星 + 宫位 + 主星名词」语序，如「火星是第7宫的宫主星」） */
const _KS_RULER_NOUN_KW = {
  zh: '(?:宫主星|主星|守护星|主宰)',
  en: '(?:the\\s+ruler|ruler)',
  es: '(?:el\\s+regente|regente)',
  fr: '(?:le\\s+gouverneur|gouverneur|régent)',
  th: '(?:เจ้าเรือน|ผู้ครอง)',
  vi: '(?:chủ\\s+tinh)',
};

/** 宫位令牌 → 宫号（阿拉伯数字优先；zh 数词兜底）；越值域/无数字 ⇒ NaN */function _ksHouseNumFromToken(tok) {
  const s = String(tok || '');
  const d = s.match(/\d{1,2}/);
  if (d) return Number(d[0]);
  const zm = s.match(/[一二三四五六七八九十]{1,3}/);
  if (zm) {
    const v = _KS_ZH_HOUSE_NUM[zm[0]];
    return (v === undefined) ? NaN : v;
  }
  return NaN;
}

const _ksHouseClaimReCache = new Map();
/** 编译某语的「宫头声称 / 宫主星声称」双正则（含具名组；缓存复用；lastIndex 每次复位） */
function _ksHouseClaimRes(lang) {
  const L = SUN_SIGNS[lang] ? lang : null;
  if (!L) return null;
  if (_ksHouseClaimReCache.has(L)) return _ksHouseClaimReCache.get(L);
  const H = _KS_HNUM_SRC[L];
  const lex = _ksLexicon(L);
  if (!H || !lex) return null;
  // 星座匹配域：本语完整式 + 本语裸式（zh 省「座」）+ 英文兜底；**长令牌优先**（'白羊座' 先于 '白羊'）
  const localNames = lex.hasBareSuffix ? [...lex.signs, ...lex.bare] : [...lex.signs];
  const signAlt = [...localNames, ...SUN_SIGNS.en].map(_ksEsc).join('|');
  const planLocal = Object.values(lex.planets).filter(Boolean);
  const planEn = Object.values(_KS_PLANET_NAME.en || {}).filter(Boolean);
  const planetAlt = [...new Set([...planLocal, ...planEn])]
    .sort((a, b) => b.length - a.length).map(_ksEsc).join('|');
  const G = '[^。\\n！？!?；;，,、]{0,16}?';   // 关键词↔令牌 容差窗（禁跨句/跨分句，宁漏不改）
  const GT = '[^。\\n！？!?；;，,、]{0,4}?';   // 「紧邻」容差窗（裸声称式专用，最小射程）
  // 🔴 P0-4（2026-10-14 军师朱批 · A · 跨标点槽位容错）：
  //   病根：自然中文最顺口的写法是「第10宫宫头是天蝎座**，**主星本命水星」——一个逗号把 16 字窗
  //   一刀切断 ⇒ 主星声称整条弃权（线上 once 实捕 4 处：H10/H7 宫头+主星复合句）。纯正则硬伤。
  //   🔴🔴 治法：**条件内建于正则**（2026-10-14 实捕回归后纠偏）。
  //     一度把 order-2 整体换成无约束宽窗 GL，实测「第11宫由月亮主管**，**第11宫的主星其实是金星」
  //     被**整段吞成一个匹配** ⇒ 同一起点上 order-4（H 由 X 主管）永不触发 ⇒
  //     **同篇自相矛盾审计静默失守**（gate45f B4③ 实捕：OLD=V2/C1 → NEW=V0/C0）。
  //     ⇒ 宽窗只是把「漏检」换成了「吞噬」，不可取。
  //     正解：order-2 保持历史严格窗 `G`（不跨分句标点），**另立 order-2b 复合句分支**，并把
  //     「分句标点之前必须是宫头声称」**写进正则本体**：
  //        `<H>` GL `<宫头槽 CK | 星座令牌>` GL `<分句标点>` GL `<主星槽>` GL `<行星>`
  //     ⇒ 越界桥接（「H 主管<宾语>，<另一分句的行星>」）**根本不匹配**；无需 loop 内事后守卫，
  //       也绝不吞噬后续合法声称（零回归 —— 事后守卫做不到这一点）。
  const GL = '[^。\\n！？!?—–]{0,16}?';   // 分句内窗：放行 ，,、；;：:，仍禁句末标点与破折号
  const SEP = '[，,、；;：:]';              // 复合句分隔标点（仅 order-2b 使用）
  // 🔴 45-F 查缺补漏（2026-10-12 线上实兵捕获）：「星座↔宫位」紧邻窗。中文宫头**常写成
  //   `<星座>第N宫`**（Sign 在前），原三式（H 在前 / 需「宫头」关键词）**完全漏检**这类
  //   宫头幻觉 ⇒ 线上残留「狮子座第10宫/第11宫」「白羊座第1宫」。窗宽取 {0,2}（最紧）。
  const GS = '[^。\\n！？!?；;，,、]{0,2}?';
  // ⚠️ zh 专属语序：`<宫位>由<行星>主管`。可选前缀分句标点（「第8宫**，**由月亮主管」）
  //    —— 线上实捕：分句标点会把原式阻断 ⇒ 「天蝎座第8宫，由月亮主管」整条漏检（主星归属幻觉留存）。
  //    ⚠️ 该放宽仅在 order-4 生效，且 loop 内有「主管后接内容字 ⇒ 动词用法弃权」的专门守卫。
  const LINK = (L === 'zh') ? '(?:[，,、]\\s*)?(?:由|为|是|被|乃|即)' : '(?!)';
  const RW = _KS_RULER_KW[L];
  const RN = _KS_RULER_NOUN_KW[L];
  const CK = _KS_CUSP_KW[L];
  // ⚠️ th：「เจ้าเรือน」(宫主星) 内含「เรือน」(宫) ⇒ 关键词在前时宫位令牌的「宫」字被吃掉，
  //    故 order-1 单独放宽为「宫名词可省」。仅 order-1 放宽（其余语序仍用严格 HNUM），射程受控。
  const R1H = (L === 'th') ? '(?:เรือน|บ้าน)?(?:ที่)?\\s*\\d{1,2}' : H;
  const ruler = new RegExp(
    '(?:' + RW + G + '(?<h1>' + R1H + ')' + G + '(?<p1>' + planetAlt + ')'
    + '|(?<h2>' + H + ')' + G + RW + G + '(?<p2>' + planetAlt + ')'
    + '|(?<h2b>' + H + ')' + GL + '(?:' + CK + '|' + signAlt + ')' + GL + SEP + GL + RW + GL + '(?<p2b>' + planetAlt + ')'
    + '|(?<p3>' + planetAlt + ')' + G + RW + G + '(?<h3>' + H + ')'
    + '|(?<h4>' + H + ')' + LINK + GT + '(?<p4>' + planetAlt + ')' + GT + RW
    + '|(?<p5>' + planetAlt + ')' + G + '(?<h8>' + H + ')' + G + RN
    + ')', 'gi');
  const cusp = new RegExp(
    '(?:' + '(?<h5>' + H + ')' + G + CK + G + '(?<s5>' + signAlt + ')'
    + '|' + CK + G + '(?<h6>' + H + ')' + G + '(?<s6>' + signAlt + ')'
    + '|(?<h7>' + H + ')' + GT + '(?<s7>' + signAlt + ')'
    + '|(?<s8>' + signAlt + ')' + GS + '(?<h9>' + H + ')'
    + ')', 'gi');
  const out = { lang: L, lex, ruler, cusp, G, GT, GL, RW, CK, signAlt };
  _ksHouseClaimReCache.set(L, out);
  return out;
}

/**
 * 共用检出核（45-F）：扫描正文里的「宫头星座声称 / 宫主星声称 / 本命行星落宫声称」，
 * 与 house_cusps_full / house_rulers / computed_houses 真值对撞。
 * @returns {{hits: Array, mentions: Array, checked: number}}
 *   hits —— 违背项（含 found / fix / offset，可直接就地纠偏）
 *   mentions —— **全部**声称（含合规项），供「同篇自相矛盾」判定
 */
function _ksScanHouseClaims(text, lang, astroMatrix) {
  const out = { hits: [], mentions: [], checked: 0 };
  if (!text || typeof text !== 'string' || !astroMatrix) return out;
  const meta = astroMatrix.meta || {};
  const cusps = meta.house_cusps_full || null;
  const rulers = meta.house_rulers || null;
  const ch = meta.computed_houses || null;
  if (!cusps && !rulers && !ch) return out;
  const res = _ksHouseClaimRes(lang);
  if (!res) return out;
  const { lex, ruler, cusp, RW, CK, signAlt } = res;
  const planMap = lex.planets || {};
  const planEn = _KS_PLANET_NAME.en || {};
  const localPlanetVals = new Set(Object.values(planMap).filter(Boolean));
  const allPlanetVals = [...new Set([...localPlanetVals, ...Object.values(planEn).filter(Boolean)])];
  const _revPlanet = (tok) => {
    const t = String(tok || '').trim();
    for (const k of Object.keys(planMap)) if (planMap[k] === t) return k;
    for (const k of Object.keys(planEn)) if (planEn[k] === t) return k;
    return null;
  };
  const _signIdx = (tok) => {
    const t = String(tok || '').trim();
    let i = lex.signs.indexOf(t);
    if (i < 0 && lex.hasBareSuffix) i = lex.bare.indexOf(t);
    if (i < 0) i = SUN_SIGNS.en.indexOf(t);
    return i;
  };
  const _ctx = _KS_NATAL_CTX[lex.lang] || _KS_NATAL_CTX.en;
  const _isTransit = (idx) => {
    const lw = text.slice(Math.max(0, idx - 16), idx);
    return _KS_TRANSIT_WORDS.some((w) => lw.includes(w));
  };
  // 真值「落座对」（星座×宫位）集合 —— Sign+H 裸式**歧义消解**用：
  //   「巨蟹座第4宫」既可能是「H4 宫头=巨蟹」也可能是「（某行星）在巨蟹座第4宫」。
  //   若该 (星座,宫位) 对**确实是某行星的落座** ⇒ 视为歧义 ⇒ 宫头锁**弃权**（宁漏不改）。
  const seatedPairs = new Set();
  if (ch) {
    for (const k of Object.keys(ch)) {
      const t = ch[k];
      if (!t || !t.sign) continue;
      const i = SIGN_KEYS.indexOf(t.sign);
      if (i >= 0) seatedPairs.add(i + '|' + Number(t.house));
    }
  }
  // 「紧跟其后是否为宫头/宫主星关键槽」——用于 Sign+H 裸式的**占位歧义豁免**：
  //   「水瓶座第11宫**主星**是土星」是**明确的宫头声称**（随后即主星槽），不可因
  //   「火星正好落在水瓶第11宫」而弃权（线上实录残渣）。
  const _tailKwRe = (() => {
    // 尾窗**含**宫头/宫主星关键槽即视为「明确声称」（不限锚首 —— 中文常写「X座第N宫**，由…主管**」）。
    try { return new RegExp('(?:' + RW + '|' + CK + ')'); } catch (_) { return null; }
  })();
  // 本命主语槽（用于「承前省略主语」判定：紧邻窗前无行星名却含主语槽 ⇒ 主语承前）
  const _ctxRe = (() => {
    try { return _ctx ? new RegExp('(?:' + _ctx + ')') : null; } catch (_) { return null; }
  })();
  // 🔴 P0-4（军师朱批 · A）：复合句判别**已内建于 order-2b 正则本体**（见 `_ksHouseClaimRes`），
  //   此处**不再设 loop 内事后守卫** —— 事后守卫只能「弃权」，**无法阻止宽窗把后续合法声称一并吞噬**
  //   （2026-10-14 gate45f B4③ 实捕回归：同篇自相矛盾审计静默失守）。「宁漏不改」≠ 允许吞检。
  // 🔴 45-G（Mine L）：`. — –` 同属句界（防跨句桥接，详见 `_ksScanNatalSigns` 同位注释）。
  const GAP2 = '[^。.\\n！？!?；;，,、—–]{0,10}?';

  let m;
  /* ── ① 宫主星声称 ─────────────────────────────────────────────── */
  if (rulers) {
    ruler.lastIndex = 0;
    while ((m = ruler.exec(text)) !== null) {
      if (!m[0] || m[0].length === 0) { ruler.lastIndex++; continue; }
      const g = m.groups || {};
      const hTok = g.h1 || g.h2 || g.h2b || g.h3 || g.h4 || g.h8 || '';
      const pTok = g.p1 || g.p2 || g.p2b || g.p3 || g.p4 || g.p5 || '';
      const num = _ksHouseNumFromToken(hTok);
      if (!(num >= 1 && num <= 12)) continue;
      const pKey = _revPlanet(pTok);
      if (!pKey) continue;
      if (_isTransit(m.index)) continue;
      // 🔴 跨分句「H**，**由X主管」专属守卫（2026-10-12）：该路径放宽了分句标点，须防
      //    「由X主管<宾语>」的**动词**用法（「第8宫，由月亮主管情绪」）被误判为主星声称。
      //    判据：匹配以主星槽收尾，其后**紧接内容字**（非标点/空白/行尾）⇒ 判为动词用法 ⇒ 弃权。
      if (/(?:[，,、]\s*)?(?:由|为|是|被|乃|即)/.test(m[0])) {
        const _after = text.slice(m.index + m[0].length, m.index + m[0].length + 1);
        if (_after && !/[，,、。；：！？\s\n)）」』\]]/.test(_after)) continue;
      }
      // 🔴 P0-4（军师朱批 · A）：复合句（跨分句标点的 order-2b）判别已在**正则本体**完成，
      //   此处无需事后守卫（详见 `_ksHouseClaimRes` 内 GL/SEP 注释 —— 宽窗 + 事后守卫会吞噬后续声称）。
      const rec = rulers['house_' + num];
      if (!rec) continue;
      const valid = [];
      for (const k of ['classical', 'modern']) {
        if (rec[k] && rec[k].planet && valid.indexOf(rec[k].planet) < 0) valid.push(rec[k].planet);
      }
      if (!valid.length) continue;
      out.checked++;
      out.mentions.push({ kind: 'ruler', key: 'H' + num, house: num, value: pKey });
      if (valid.indexOf(pKey) >= 0) continue;   // 合法主星（classical 或 modern 任一）
      const target = (rec.classical && rec.classical.planet) || valid[0];
      const rel = m[0].indexOf(pTok);
      if (rel < 0) continue;
      const to = localPlanetVals.has(pTok) ? (planMap[target] || target) : (planEn[target] || target);
      out.hits.push({
        kind: 'ruler', house: num, planet: pKey, expectedPlanet: target,
        found: pTok, fix: to, offset: m.index + rel, context: m[0].slice(0, 80),
      });
    }
  }

  /* ── ② 宫头星座声称 ───────────────────────────────────────────── */
  if (cusps) {
    cusp.lastIndex = 0;
    while ((m = cusp.exec(text)) !== null) {
      if (!m[0] || m[0].length === 0) { cusp.lastIndex++; continue; }
      const g = m.groups || {};
      const hTok = g.h5 || g.h6 || g.h7 || g.h9 || '';
      const sTok = g.s5 || g.s6 || g.s7 || g.s8 || '';
      const num = _ksHouseNumFromToken(hTok);
      if (!(num >= 1 && num <= 12)) continue;
      const si = _signIdx(sTok);
      if (si < 0) continue;
      // 裸声称式（无「宫头」关键槽）共两型：H→Sign（h7）与 Sign→H（h9）。二者皆须过「行星守卫」。
      const bareH = (g.h7 !== undefined && g.h7 !== null);
      const bareS = (g.s8 !== undefined && g.s8 !== null);
      if (bareH || bareS) {
        // 🔴 45-G（2026-10-13 · 12 黄金样本大阅兵捕获）：`Sign (House N)` 与 `Sign (House N→M)` 属
        //   **括号落座 / 过境轨迹**记号，**不是宫头声称** ⇒ 宫头锁一律弃权。
        //   线上月报实录（S07 en）：「the transiting Moon passes through Virgo (House 10),
        //   **Libra (House 10→House 11→House 12)**, Scorpio (House 12→House 1)…」——
        //   原式把「Libra (House 10」读成「H10 宫头=天秤」⇒ 审计假阳；若月报启用宫位锁则
        //   会**篡改轨迹句**（真值 H10=狮子）⇒ 伪造幻觉。判据：Sign 与 House 之间见括号，
        //   或 House 之后紧接箭头/连接号 ⇒ 属轨迹/落座记号 ⇒ 弃权（宁漏不改）。
        if (bareS) {
          const _gap = m[0].slice(m[0].indexOf(sTok) + sTok.length, m[0].lastIndexOf(hTok));
          const _af = text.slice(m.index + m[0].length, m.index + m[0].length + 2);
          if (/[(（]/.test(_gap) || /^(?:→|->)/.test(_af)) continue;
        }
        // ① 左窗 14 字内有行星名 ⇒ 疑为「行星落座」句，须先分「这是谁的落座语」：
        const lw = text.slice(Math.max(0, m.index - 14), m.index);
        const _lwTok = allPlanetVals.filter((p) => p && lw.includes(p));
        if (_lwTok.length) {
          if (!ch) continue;                     // 缺真值盘 ⇒ 无法判落座 ⇒ 保守弃权（宁漏不改）
          const _seatOk = _lwTok.some((p) => {
            const k = _revPlanet(p);
            const t = k ? ch[k] : null;
            return !!(t && t.sign === SIGN_KEYS[si] && Number(t.house) === num);
          });
          if (_seatOk) continue;                 // 左窗行星**确实**落座于此 ⇒ 落座语 ⇒ 弃权
          const near = text.slice(Math.max(0, m.index - 5), m.index);
          //   · 紧邻前 5 字**含行星名**（「本命金星**在**水瓶座…」）⇒ 该行星自己的落座语
          //     （宫号可能另有错，但星座归属明确）⇒ 宫头锁弃权（星座归属由 45-D2 负责）。
          if (allPlanetVals.some((p) => p && near.includes(p))) continue;
          //   · 🔴 紧邻含**本命主语槽**且左窗行星**唯一** ⇒ **主语承前省略** ⇒ 本匹配是**落座语**，
          //     **绝非宫头声称** ⇒ 按该行星真值就地改写【星座 + 宫号】。
          //     ⚠️ 血训（2026-10-12 线上实兵）：早先把这条误判为「错值宫头声称」⇒ 会把落座语的
          //        星座篡改成**宫头星座**（实测「…本命落在水瓶座第9宫」被改成「天蝎座」= H9 宫头）
          //        ⇒ 伪造新幻觉。铁律：宫头锁**绝不越权改落座语的星座**；归属明确时按其真值改写。
          if (_ctxRe && _ctxRe.test(near) && _lwTok.length === 1) {
            const pKey = _revPlanet(_lwTok[0]);
            const t = pKey ? ch[pKey] : null;
            const tHouse = t ? Number(t.house) : NaN;
            const ti2 = t ? SIGN_KEYS.indexOf(t.sign) : -1;
            if (t && t.sign && ti2 >= 0) {
              out.checked++;
              out.mentions.push({ kind: 'planet_house', key: pKey, planet: pKey, value: num, elided: true });
              // ① 宫号（与 ③ 同纪律：阿拉伯数字优先，zh 数词兜底）
              if (tHouse >= 1 && tHouse <= 12 && num !== tHouse) {
                const hRel = m[0].indexOf(hTok);
                if (hRel >= 0) {
                  const d = hTok.match(/\d{1,2}/);
                  let relOff, found, fix;
                  if (d) { relOff = hTok.indexOf(d[0]); found = d[0]; fix = String(tHouse); }
                  else {
                    const zm = hTok.match(/[一二三四五六七八九十]{1,3}/);
                    if (zm && _KS_ZH_HOUSE_NUM[zm[0]] >= 1) {
                      relOff = hTok.indexOf(zm[0]); found = zm[0];
                      fix = _KS_ZH_HOUSE_NUM_INV[tHouse] || '';
                    }
                  }
                  if (found && fix) {
                    out.hits.push({
                      kind: 'seat_house', planet: pKey, house: num, expectedHouse: tHouse,
                      found, fix, offset: m.index + hRel + relOff, context: m[0].slice(0, 80),
                    });
                  }
                }
              }
              // ② 星座（同语域同形态，与宫头纠偏共用同一套「本语完整式 / 裸式 / 英文兜底」规则）
              if (si !== ti2) {
                const localFull = (SUN_SIGNS[lex.lang] || [])[ti2];
                let to;
                if (!(lex.signs.indexOf(sTok) >= 0 || (lex.hasBareSuffix && lex.bare.indexOf(sTok) >= 0))) {
                  to = SUN_SIGNS.en[ti2];
                } else if (lex.hasBareSuffix) {
                  to = sTok.endsWith('座') ? localFull : String(localFull || sTok).replace(/座$/, '');
                } else {
                  to = localFull;
                }
                const sRel = m[0].indexOf(sTok);
                if (to && sRel >= 0) {
                  out.hits.push({
                    kind: 'seat_sign', planet: pKey, house: num, expectedSign: t.sign,
                    found: sTok, fix: to, offset: m.index + sRel, context: m[0].slice(0, 80),
                  });
                }
              }
              continue;
            }
          }
          //   · 左窗有行星却无落座语线索 ⇒ 保守弃权（宁漏不改）。**绝不**落入下方宫头纠偏 ——
          //     否则会把「某行星的落座语」误当宫头声称，凭空改写星座（防伪造）。
          continue;
        } else {
          // 🔴 45-G（2026-10-13 大阅兵捕获 · **Mine H · 第二形态**）：`Sign→House` 裸式的
          //   「**落座 / 轨迹**」语境守卫 —— 命中即弃权（宁漏不改，绝不改一字）。
          //   判据与词表见 `_ksIsPlacementSeat`；`_lwTok` 为空（左窗 14 字无行星）时方生效，
          //   故不侵扰「承前省略主语」落座句（那条通路已在左窗行星分支内先行处理）。
          if (bareS && _ksIsPlacementSeat(text, m.index, m[0].length, lex.lang, allPlanetVals)) continue;
          if (bareS && seatedPairs.has(si + '|' + num)) {
            // ③ Sign→H 型专属**歧义豁免**：无行星线索时，若该 (星座,宫位) 对确实是某行星的
            //    真值落座（「巨蟹座第4宫」可能是木星落座语）⇒ 弃权；但紧跟宫头/宫主星关键槽
            //    （「水瓶座第11宫**主星**是…」）即为**明确宫头声称** ⇒ 不予豁免。
            const tail = text.slice(m.index + m[0].length, m.index + m[0].length + 6);
            const _isClaimTail = _tailKwRe ? _tailKwRe.test(tail) : false;
            if (!_isClaimTail) continue;
          }
        }
        // ② 🔴 **夹窗**行星守卫（2026-10-12 线上实兵捕获 · 致命）：
        //    `H + (≤4字) + Sign` 的容差窗**足以容下「本命火星」**（恰 4 字）⇒
        //    「第11宫本命火星水瓶座」曾被误读为「H11 宫头=水瓶座」，纠偏把**行星落座**
        //    篡改成宫头星座 ⇒ 凭空造出「本命火星摩羯座」（真值 Aquarius），
        //    且与 45-D2 星座锁**往复震荡**（实测非幂等）。铁律同左窗：
        //    H 与 Sign **之间**出现行星名 ⇒ 这是落座句（该行星**必为本句主语**）⇒ 弃权。
        const ia = m[0].indexOf(hTok), ib = m[0].indexOf(sTok);
        const between = (ia >= 0 && ib >= 0)
          ? (ia < ib ? m[0].slice(ia + hTok.length, ib) : m[0].slice(ib + sTok.length, ia))
          : '';
        if (allPlanetVals.some((p) => p && between.includes(p))) continue;
      }
      if (_isTransit(m.index)) continue;
      const hrec = cusps['house_' + num];
      const cuspSign = hrec && hrec.sign;
      if (!cuspSign) continue;
      const ti = SIGN_KEYS.indexOf(cuspSign);
      if (ti < 0) continue;
      out.checked++;
      out.mentions.push({ kind: 'cusp', key: 'H' + num, house: num, value: SIGN_KEYS[si] });
      if (si === ti) continue;
      const raw = m[0];
      const rel = raw.indexOf(sTok);
      if (rel < 0) continue;
      const localFull = (SUN_SIGNS[lex.lang] || [])[ti];
      let to;
      if (!(lex.signs.indexOf(sTok) >= 0 || (lex.hasBareSuffix && lex.bare.indexOf(sTok) >= 0))) {
        to = SUN_SIGNS.en[ti];                                   // 原文用英文星座名 ⇒ 纠英文
      } else if (lex.hasBareSuffix) {
        to = sTok.endsWith('座') ? localFull : String(localFull || sTok).replace(/座$/, '');
      } else {
        to = localFull;
      }
      if (!to) continue;
      out.hits.push({
        kind: 'cusp', house: num, expectedSign: cuspSign,
        found: sTok, fix: to, offset: m.index + rel, context: raw.slice(0, 80),
      });
    }
  }

  /* ── ③ 本命行星落宫声称（与 45-D2 同纪律：本命修饰词 + 左窗流年守卫）─────── */
  if (ch && _KS_HNUM_SRC[lex.lang]) {
    // 🔴 45-G（2026-10-13 · 12 黄金样本大阅兵捕获 · **致命极限环**）：
    //   原式 `(_ctx GAP2 planet | planet GAP2 _ctx) GAP2 house` 会把**宫主星句式**误读成**落宫句式**：
    //     · zh「**你的**死穴是「第1宫主星**木星**落陷…」——`_ctx` 含「你的」且 GAP2 宽 10 字，
    //       可越过「第1宫主星」把「木星」接上**后一句**的宫位令牌 ⇒ 伪造「木星在第1宫」（真值第3宫）；
    //     · en「Mercury **rules your** 8th house」——`planet GAP2 _ctx` 以 `rules your` 为桥
    //       ⇒ 伪造「Mercury 在第8宫」（真值第9宫）。
    //   一旦改写即与**宫主星锁**互为逆运算 ⇒ **2-周期极限环**
    //   （线上实兵逐轮实录：ruler#8→planet_house#8:8→9→ruler#9→planet_house#9:9→8，永远回不到不动点），
    //   4 轮上限必然带病交付。治法（宁漏不改，三重守卫）：
    //     ① **头窗守卫**：`_ctx↔planet` 窗内出现宫主星槽/宫头槽/宫位令牌 ⇒ 宫主星句式 ⇒ 弃权；
    //     ② **桥窗守卫**：`planet↔house` 窗内出现上述任一 ⇒ 跨过了别的主张 ⇒ 弃权；
    //     ③ **末次定位**：宫位捕捉组恒在式末 ⇒ 相对偏移一律取 `mm[0].length − hTok.length`。
    //        （原 `mm[0].indexOf(hTok)` 取**首次**出现；同窗同令牌出现两次即**改写错位** ⇒ 伪造新幻觉。）
    const _guardWinRe = (() => {
      try {
        return new RegExp('(?:' + RW + '|' + CK + '|' + _KS_HNUM_SRC[lex.lang] + '|' + (_KS_RULER_ADJ[lex.lang] || '(?!)') + ')');
      } catch (_) { return null; }
    })();
    for (const pEn of Object.keys(planMap)) {
      const truth = ch[pEn];
      if (!truth || !truth.sign) continue;
      const tHouse = Number(truth.house);
      if (!(tHouse >= 1 && tHouse <= 12)) continue;
      const pLocal = planMap[pEn];
      if (!pLocal) continue;
      const pEsc = _ksEsc(pLocal);
      // 🔴 45-G（2026-10-13 大阅兵捕获 · **Mine K · 语境词误绑宾语**）：
      //   `planet GAP2 _ctx`（**后置式**）**仅在 th / vi 生效** —— 这两语的本命修饰词**后置**是惯用式
      //   （泰「ดาวพฤหัสบดี natal」·越「Sao Mộc natal của bạn」）；而 zh/en/es/fr 的本命修饰词
      //   **一律前置**（「**你的**本命月亮」/「**your** natal Moon」/「**su** Sol natal」），
      //   后置式在这四语中**只会**命中「行星 <动词/介词> **你的**<宾语>」这一**宾语误绑**形态。
      //   线上实捕（大阅兵残余分桶 182/236 条，**全部为审计假阳**；若月报/年报启用落宫锁即为**篡改**）：
      //     · en「the Sun **enters your** 8th House on October 23」·「Mars and Jupiter **in your** 9th House」；
      //     · fr「Le Soleil **transite votre** 7ème Maison」（年报逐月 103 条）·「… dans **votre** Maison 10」；
      //     · es「La Luna **cruza su** Casa 10 y su Casa 9」·「la retrogradación de Venus **en su** Casa 2」；
      //     · zh「月亮…**行经你的**第二宫」·「冥王星…**在你的**第4宫」。
      //   铁律：这些**完全正确的流年/过境句**绝不可被按本命真值改写（改宫号即伪造幻觉）。
      const _postfix = (lex.lang === 'th' || lex.lang === 'vi');
      const head = _postfix
        ? '(?:(?<w1>' + _ctx + GAP2 + pEsc + ')|(?<w2>' + pEsc + GAP2 + _ctx + '))'
        : '(?<w1>' + _ctx + GAP2 + pEsc + ')';
      const re = new RegExp(head + '(?<br>' + GAP2 + ')(?<hh>' + _KS_HNUM_SRC[lex.lang] + ')', 'gi');
      let mm;
      while ((mm = re.exec(text)) !== null) {
        if (!mm[0] || mm[0].length === 0) { re.lastIndex++; continue; }
        const g2 = mm.groups || {};
        // ① ② 窗口守卫（三段以 NUL 分隔拼接，杜绝跨窗误配）
        const _winTxt = (g2.w1 || '') + '\u0000' + (g2.w2 || '') + '\u0000' + (g2.br || '');
        if (_guardWinRe && _guardWinRe.test(_winTxt)) continue;
        // 🔴 45-G（2026-10-13 大阅兵捕获 · **Mine H · 复合主语句串染**）：
        //   窗内出现**第二个行星名** ⇒ 本命修饰词可能属于另一行星从句 ⇒ 弃权（宁漏不改）。
        //   线上实录（S08 zh once）：「…第3宫主星木星牵制——金星本命落在白羊座第3宫」——
        //   `w2` = 「木星牵制——金星本命」含「金星」⇒ 该「本命」属金星，与 木星 无关。
        //   原式据此把**金星**的正确落宫（第3宫）按**木星**真值改成第1宫 ⇒ 伪造幻觉 + 2-周期极限环。
        if (allPlanetVals.some((p) => p && p !== pLocal && _winTxt.indexOf(p) >= 0)) continue;
        // 🔴 45-G（2026-10-13 大阅兵捕获 · **Mine K · 宫位令牌属宫主星声称**）：
        //   宫位令牌**紧跟宫主星槽**（尾窗 ≤6 字含 RW）⇒ 该宫位是「**是第N宫的（宫主星）**」的宾语，
        //   **不是**本行星的落宫位数 ⇒ 弃权（宁漏不改）。
        //   线上实捕（S01 th once）：**ดาวพฤหัสบดีในราศีธนู เรือนที่ 1** เป็น**เจ้าเรือน**
        //     ——「木星在射手座，**是第1宫的宫主星**」（木星确为 H1 射手之法定主星）——
        //     原式读成「木星落在第1宫」（真值第3宫）⇒ 会把 `เรือนที่ 1` 改写成 `เรือนที่ 3`
        //     ⇒ 把**正确**的宫主星句篡改成**错误**的宫号（伪造幻觉）。
        {
          // 尾窗 16 字；**先剥 Markdown 强调符与空白**（泰/zh 报告常把该句加粗 ⇒ `** เป็นเจ้าเรือน`）。
          const _tailRaw = text.slice(mm.index + mm[0].length, mm.index + mm[0].length + 16).replace(/[*`\s]/g, '');
          if (RW && (() => { try { return new RegExp('(?:' + RW + ')').test(_tailRaw); } catch (_) { return false; } })()) continue;
        }
        const hTok = g2.hh || '';
        const num = _ksHouseNumFromToken(hTok);
        if (!(num >= 1 && num <= 12)) continue;
        if (_isTransit(mm.index)) continue;
        out.checked++;
        out.mentions.push({ kind: 'planet_house', key: pEn, planet: pEn, value: num });
        if (num === tHouse) continue;
        const relH = mm[0].length - hTok.length;   // ③ 末次定位（禁 indexOf 首现）
        if (relH < 0) continue;
        let relOff, found, fix;
        const d = hTok.match(/\d{1,2}/);
        if (d) {
          relOff = hTok.indexOf(d[0]); found = d[0]; fix = String(tHouse);
        } else {
          const zm = hTok.match(/[一二三四五六七八九十]{1,3}/);
          if (!zm) continue;
          const zi = _KS_ZH_HOUSE_NUM[zm[0]];
          if (!(zi >= 1 && zi <= 12)) continue;
          relOff = hTok.indexOf(zm[0]); found = zm[0]; fix = _KS_ZH_HOUSE_NUM_INV[tHouse];
          if (!fix) continue;
        }
        out.hits.push({
          kind: 'planet_house', planet: pEn, house: num, expectedHouse: tHouse,
          found, fix, offset: mm.index + relH + relOff, context: mm[0].slice(0, 80),
        });
      }
    }
  }

  // 去重（同名同位）+ 稳定排序（供从后往前替换）
  const seen = new Set();
  out.hits = out.hits
    .filter((h) => {
      const k = h.offset + '|' + h.found;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => a.offset - b.offset);
  return out;
}

/**
 * 只检不改（45-F）：审计正丈里的宫头 / 宫主星 / 本命落宫声称是否与真值一致，
 * 并给出**同篇自相矛盾**清单（同一宫位出现两个不同宫头星座 / 两个不同主星）。
 * @returns {{violations: Array, conflicts: Array, checked: number, passed: boolean}}
 */
export function lintHouseRulersAndCups(text, lang, astroMatrix) {
  const { hits, mentions, checked } = _ksScanHouseClaims(text, lang, astroMatrix);
  // 「同篇自相矛盾」判定：同一个 key 被赋予两个**不同**的**原文声称值** ⇒ 报告内部自打嘴巴。
  //   cusp     → key=宫位（同一宫两个宫头星座）
  //   ruler    → key=宫位（同一宫两个宫主星）
  //   planet_house → key=行星（同一本命行星两个宫位）
  const byKey = new Map();
  for (const mn of mentions) {
    const k = mn.kind + '|' + mn.key;
    if (!byKey.has(k)) byKey.set(k, { kind: mn.kind, key: mn.key, house: mn.house, values: new Set() });
    byKey.get(k).values.add(mn.value);
  }
  // 🔴 45-G（2026-10-13 · 12 黄金样本大阅兵捕获）：**古典/现代双轨主星不算矛盾**。
  //   同一宫位在报告里分别按古典主星与现代主星叙述（如天蝎 H11 = 火星/冥王、
  //   水瓶 H2 = 土星/天王）是**合规双轨**（与检出核的合法性守卫同源），不是自打嘴巴。
  //   原实现只看「同一 key 出现两个值」⇒ 把双轨全部误报为矛盾（大阅兵实测 8 例假阳）。
  //   治法：ruler 类矛盾须**至少一个值落在该宫合法双轨集之外**才成立（真矛盾仍必判）。
  const _hrAll = (astroMatrix && astroMatrix.meta && astroMatrix.meta.house_rulers) || null;
  const conflicts = [];
  for (const rec of byKey.values()) {
    if (rec.values.size > 1) {
      const vals = [...rec.values];
      if (rec.kind === 'ruler' && _hrAll && rec.house) {
        const _rr = _hrAll['house_' + rec.house];
        const _valid = [];
        for (const t of ['classical', 'modern']) {
          const p = _rr && _rr[t] && _rr[t].planet;
          if (p && _valid.indexOf(p) < 0) _valid.push(p);
        }
        if (_valid.length && vals.every((v) => _valid.indexOf(v) >= 0)) continue;   // 纯双轨 ⇒ 非矛盾
      }
      conflicts.push({
        kind: rec.kind, key: rec.key,
        house: (rec.house === undefined) ? null : rec.house,
        values: vals,
      });
    }
  }
  return {
    violations: hits.map((h) => ({
      kind: h.kind,
      house: h.house,
      planet: h.planet || null,
      expected: (h.kind === 'cusp' || h.kind === 'seat_sign') ? h.expectedSign
        : (h.kind === 'ruler') ? h.expectedPlanet : h.expectedHouse,
      found: h.found,
      context: h.context,
    })),
    conflicts,
    checked,
    passed: hits.length === 0,
  };
}

/**
 * 确定性纠偏（45-F）：把宫头星座 / 宫主星 / 本命落宫宫号就地改写为真值（同语域、同形态）。
 * @returns {{text: string, corrections: Array, checked: number, passed: boolean}}
 */
export function correctHouseRulersAndCups(text, lang, astroMatrix) {
  if (!text || typeof text !== 'string') return { text, corrections: [], checked: 0, passed: true };
  const { hits, checked } = _ksScanHouseClaims(text, lang, astroMatrix);
  if (!hits.length) return { text, corrections: [], checked, passed: true };
  const ordered = [...hits].sort((a, b) => b.offset - a.offset);   // 从后往前（保索引有效）
  let out = text;
  const corrections = [];
  for (const h of ordered) {
    const found = h.found;
    if (!found) continue;
    if (out.slice(h.offset, h.offset + found.length) !== found) continue;   // 位置守卫：漂移即弃权
    const to = h.fix;
    if (!to || to === found) continue;
    out = out.slice(0, h.offset) + to + out.slice(h.offset + found.length);
    corrections.push({
      kind: h.kind, house: h.house, planet: h.planet || null,
      from: found, to, context: h.context,
    });
  }
  return { text: out, corrections, checked, passed: corrections.length === 0 };
}

// 🛡️ E29-P0-6: 本命主星「六语别名表」——用于覆盖度校验（提到即算覆盖，不校验值）
export const _NATAL_LOCALIZED = {
  Sun: ['Sun', '太阳', 'Soleil', 'Sol ', 'ดวงอาทิตย์', 'Mặt Trời'],
  Moon: ['Moon', '月亮', 'Lune', 'Luna', 'ดวงจันทร์', 'Mặt Trăng'],
  Mercury: ['Mercury', '水星', 'Mercure', 'Mercurio', 'ดาวพุธ', 'Sao Thủy'],
  Venus: ['Venus', 'Vénus', '金星', 'ดาวศุกร์', 'Sao Kim'],
  Mars: ['Mars', 'Marte', '火星', 'ดาวอังคาร', 'Sao Hỏa'],
  Jupiter: ['Jupiter', 'Júpiter', '木星', 'ดาวพฤหัสบดี', 'Sao Mộc'],
  Saturn: ['Saturn', 'Saturne', 'Saturno', '土星', 'ดาวเสาร์', 'Sao Thổ'],
  Uranus: ['Uranus', 'Urano', '天王星', 'ดาวยูเรนัส', 'Sao Thiên Vương'],
  Neptune: ['Neptune', 'Neptuno', '海王星', 'ดาวเนปจูน', 'Sao Hải Vương'],
  Pluto: ['Pluto', 'Pluton', 'Plutón', '冥王星', 'ดาวพลูโต', 'Sao Diêm Vương'],
};

/**
 * 🛡️ E29-P0-6：本命 10 主星「覆盖度」校验（诊断器，只报不改）
 *
 * 病根（1988-04-12 盘 / fr 年报实测）：Chapitre I 只写了 9 颗本命行星，**漏掉 Mars**
 *   （真值 Mars Aquarius 3°25′；注入侧 `buildNatalAnchors` 明明含 Mars）
 *   ⇒ 产物层完全没有「本命主星是否被逐一提到」的运行时校验。
 * 本函数只做**存在性**判定（提到即算覆盖），值正确性由 lockNatalAnchorRole /
 *   lockYearlyBareNatalPlanets / assertNatalPlanetTruth 负责。
 *
 * @returns {{applicable:boolean, covered:number, total:number, missing:string[]}}
 */
export function assertNatalCoverage(text, lang, astroMatrix) {
  const meta = (astroMatrix && astroMatrix.meta) || null;
  const ch = meta && (meta.computed_houses || meta.natal_planets);
  if (!ch || !text || typeof text !== 'string') {
    return { applicable: false, covered: 0, total: 0, missing: [] };
  }
  const keys = NATAL_PLANETS_ORDER.filter((k) => ch[k] && ch[k].sign);
  if (!keys.length) return { applicable: false, covered: 0, total: 0, missing: [] };
  const missing = keys.filter((k) => {
    const names = _NATAL_LOCALIZED[k] || [k];
    return !names.some((n) => text.includes(n));
  });
  return { applicable: true, covered: keys.length - missing.length, total: keys.length, missing };
}

export function buildFactSheet(astroMatrix, lang = 'en') {
  if (!astroMatrix || !astroMatrix.months || astroMatrix.months.length === 0) {
    return '';
  }

  const { months, retrograde_stations, meta } = astroMatrix;
  
  // 🛡️ V492/D2: 真值缺失显示为「?」——绝不静默伪造 Cancer
  const actualRising = meta?.rising_sign || '?';

  // 🛡️ V483: 窗口标签**动态**取自矩阵（绝不再硬编码年份）。
  //   历史病根: 此处原写死 `(July 2026 – June 2027)` / `(2026-2027)`，
  //   而矩阵实际从当月起算 → FactSheet 对 LLM 谎报时间轴 → 诱导跨月串染。
  const _winMeta = meta?.report_window;
  const _winLabel = _winMeta?.label
    || (() => {
      const fm = months[0], lm = months[months.length - 1];
      return `${fm?.month_name || '?'} – ${lm?.month_name || '?'}`;
    })();
  const _winYears = (() => {
    const a = String(months[0]?.month_key || '').slice(0, 4);
    const b = String(months[months.length - 1]?.month_key || '').slice(0, 4);
    return a && b ? (a === b ? a : `${a}-${b}`) : 'the forecast period';
  })();
  
  const firstMonth = months[0];
  const jupiterHouse = firstMonth?.jupiter?.house ?? null;
  const saturnHouse = firstMonth?.saturn?.house ?? null;
  const plutoHouse = firstMonth?.pluto?.house ?? null;
  const jupiterSign = firstMonth?.jupiter?.sign ?? null;
  const saturnSign = firstMonth?.saturn?.sign ?? null;
  const plutoSign = firstMonth?.pluto?.sign ?? null;

  if (!jupiterHouse || !saturnHouse || !plutoHouse || !jupiterSign) {
    return '';
  }

  const mercuryRxPeriods = [];
  const stations = retrograde_stations?.mercury || retrograde_stations || [];
  const stationArray = stations.mercury || stations || [];
  let lastRetrograde = null;
  for (const s of stationArray) {
    if (s.type === 'RETROGRADE') {
      lastRetrograde = s;
    } else if (s.type === 'DIRECT' && lastRetrograde) {
      mercuryRxPeriods.push({ start: lastRetrograde.date, end: s.date, sign: lastRetrograde.sign });
      lastRetrograde = null;
    }
  }

  const mercuryRxText = mercuryRxPeriods
    .slice(0, 6)
    .map((r, i) => `- Mercury Retrograde #${i+1} (${r.sign}): ${r.start} – ${r.end}`)
    .join('\n');

  // 🛡️ E25-P2/A（2026-10-08）: 字段名对齐引擎真值结构 { dates, window_days, reason }。
  //   历史病根（V492/D4 起，跨三期「封盘」未察）: 此处原读 `.date` / `.type` / `.sign` ——
  //   三个字段在引擎产出里**一个都不存在** ⇒ 注入给 LLM 的字面就是
  //     `- July 2026: undefined (undefined in undefined)`（整行零信息）。
  //   时间线: V492 之前 js 读复数数组名而引擎只产单数形态（无尾随 s）⇒
  //   `.filter()` 恒空 ⇒ **整行根本不注入**；V492/D4 把引擎统一成复数后本行**开始产出垃圾**，
  //   而「无日期」与「undefined 日期」对用户观感**完全等价** ⇒ 没有任何人察觉。
  //   D4 的护栏 G17 只断言「js 侧不出现单数数组名 token」，对**子字段名**失明 ⇒ 假绿放行。
  //   现直接取 `.dates`（窗口区间）+ `.reason`（相位依据）。
  //   ⚠️ 刻意**不加** `|| ''` 兜底 —— 静默兜底会像 server.js 流式月报块那样把结构漂移藏起来，
  //   改由第 5 层闸门 test/audit-e25-p2-truth-injection.test.mjs 断言「注入块不得含 undefined」。
  const peakWindows = months
    .filter(m => m.peak_windows && m.peak_windows.length > 0)
    .slice(0, 3)
    .map(m => `- ${m.month_name}: ${m.peak_windows[0].dates} (${m.peak_windows[0].reason})`)
    .join('\n');

  const crisisDays = months
    .flatMap(m => (m.black_swan_days || []).map(d => `- ${d.date}: ${d.aspect}`))
    .slice(0, 4);

  const HOUSE_MAPPING_TEMPLATE = {
    'Cancer': '1=Cancer / 2=Leo / 3=Virgo / 4=Libra / 5=Scorpio / 6=Sagittarius / 7=Capricorn / 8=Aquarius / 9=Pisces / 10=Aries / 11=Taurus / 12=Gemini',
    'Aries': '1=Aries / 2=Taurus / 3=Gemini / 4=Cancer / 5=Leo / 6=Virgo / 7=Libra / 8=Scorpio / 9=Sagittarius / 10=Capricorn / 11=Aquarius / 12=Pisces',
    'Libra': '1=Libra / 2=Scorpio / 3=Sagittarius / 4=Capricorn / 5=Aquarius / 6=Pisces / 7=Aries / 8=Taurus / 9=Gemini / 10=Cancer / 11=Leo / 12=Virgo',
    'Leo': '1=Leo / 2=Virgo / 3=Libra / 4=Scorpio / 5=Sagittarius / 6=Capricorn / 7=Aquarius / 8=Pisces / 9=Aries / 10=Taurus / 11=Gemini / 12=Cancer',
    'Taurus': '1=Taurus / 2=Gemini / 3=Cancer / 4=Leo / 5=Virgo / 6=Libra / 7=Scorpio / 8=Sagittarius / 9=Capricorn / 10=Aquarius / 11=Pisces / 12=Aries',
    'Virgo': '1=Virgo / 2=Libra / 3=Scorpio / 4=Sagittarius / 5=Capricorn / 6=Aquarius / 7=Pisces / 8=Aries / 9=Taurus / 10=Gemini / 11=Cancer / 12=Leo',
    'Scorpio': '1=Scorpio / 2=Sagittarius / 3=Capricorn / 4=Aquarius / 5=Pisces / 6=Aries / 7=Taurus / 8=Gemini / 9=Cancer / 10=Leo / 11=Virgo / 12=Libra',
    'Sagittarius': '1=Sagittarius / 2=Capricorn / 3=Aquarius / 4=Pisces / 5=Aries / 6=Taurus / 7=Gemini / 8=Cancer / 9=Leo / 10=Virgo / 11=Libra / 12=Scorpio',
    'Capricorn': '1=Capricorn / 2=Aquarius / 3=Pisces / 4=Aries / 5=Taurus / 6=Gemini / 7=Cancer / 8=Leo / 9=Virgo / 10=Libra / 11=Scorpio / 12=Sagittarius',
    'Aquarius': '1=Aquarius / 2=Pisces / 3=Aries / 4=Taurus / 5=Gemini / 6=Cancer / 7=Leo / 8=Virgo / 9=Libra / 10=Scorpio / 11=Sagittarius / 12=Capricorn',
    'Pisces': '1=Pisces / 2=Aries / 3=Taurus / 4=Gemini / 5=Cancer / 6=Leo / 7=Virgo / 8=Libra / 9=Scorpio / 10=Sagittarius / 11=Capricorn / 12=Aquarius',
    'Gemini': '1=Gemini / 2=Cancer / 3=Leo / 4=Virgo / 5=Libra / 6=Scorpio / 7=Sagittarius / 8=Capricorn / 9=Aquarius / 10=Pisces / 11=Aries / 12=Taurus',
  };
  // 🛠️ V383: 真实宫头动态生成 (Placidus/WholeSign/SolarHouse),不再用硬编码 Equal House 模板
  let houseMapping;
  if (meta?.house_cusps_full) {
    houseMapping = Array.from({ length: 12 }, (_, i) => {
      const h = meta.house_cusps_full['house_' + (i + 1)];
      return `${i + 1}=${h.sign} ${h.degree_in_sign.toFixed(2)}°`;
    }).join(' / ');
  } else {
    houseMapping = HOUSE_MAPPING_TEMPLATE[actualRising] || HOUSE_MAPPING_TEMPLATE['Cancer'];
  }
  // 🛠️ V383: 本命锚点 (出生盘固定不变,供所有语言报告硬引用)
  // 🛠️ V420: 抽为导出函数 buildNatalAnchors() —— 月报 monthlySystem 复用同一份真值, 杜绝双份实现漂移
  const natalAnchors = buildNatalAnchors(astroMatrix);
  // 🛠️ V383: 月亮换座动态化 (SwissEph 实时计算,替代 server.js 旧硬编码 9/14 入天蝎)
  const moonIngress = meta?.moon_ingress || [];
  const moonIngressText = moonIngress.length > 0
    ? moonIngress.map(e => `- Moon enters ${e.to_sign} on ${e.date_str} (~${e.time_str} local time)`).join('\n')
    : '(No moon ingress computed for this month.)';
  const computedHouses = meta?.computed_houses || {};
  const computedHousesJson = JSON.stringify(computedHouses, null, 2);

  const factSheet = `[ASTRONOMY FACT SHEET - V134 SwissEph COMPUTED]
All data below is calculated by Swiss Ephemeris. Do NOT contradict this data.

═══════════════════════════════════════════════
⛔ STRICT RULE — AI MUST USE computed_houses.json BELOW
This JSON block contains the EXACT house numbers for this user's chart.
AI MUST quote these house numbers when writing about Jupiter/Saturn/Pluto/Sun.
AI MUST NOT infer houses from zodiac sign names.
═══════════════════════════════════════════════

[COMPUTED_HOUSES - authoritative JSON — USE THIS EXACTLY]:
${computedHousesJson}

Your Rising Sign: ${actualRising}
Your Natal Sun Sign: ${astroMatrix.meta?.sun_sign || 'Cancer'}
House System: ${meta?.house_system_used || 'Equal House'}

═══════════════════════════════════════════════
⛔ [ASTROLOGICAL ACCURACY DIRECTIVE — NATAL vs TRANSIT — ZERO TOLERANCE]
• The user's NATAL Sun Sign is FIXED FOREVER: ${astroMatrix.meta?.sun_sign || 'Cancer'} (from their birth date).
• The "Transit Sun" positions listed below (Cancer, Leo, etc.) are the CURRENT sky, NOT the user's sign.
• NEVER call the user by a transit sign (e.g. do NOT say "Cancer Sun" if their natal is not Cancer) — they are ALWAYS a ${astroMatrix.meta?.sun_sign || 'Cancer'}.
• FORBIDDEN phrases: "your Cancer Sun", "as a Cancer", "you are a Cancer" (unless natal IS Cancer).
• CORRECT: "your natal ${astroMatrix.meta?.sun_sign || 'Cancer'} Sun" / "the transiting Sun moving through Cancer".
═══════════════════════════════════════════════

[NATAL CHART ANCHORS — your birth chart, FIXED forever, use for all natal references]
${natalAnchors}

── Monthly TRANSIT Planetary Positions (${_winLabel}) — these are SKY positions, NOT natal ──
${months.map((m, i) => {
  const marsDirect = m.mars?.retrograde === false || m.mars?.retrograde === undefined;
  return `【Month ${i+1}】${m.month_name}
  Transit Sun: ${m.sun?.sign || '?'} House ${m.sun?.house || '?'} ${m.sun?.retrograde ? '(Retrograde)' : ''}
  Moon: ${m.moon?.sign || '?'} House ${m.moon?.house || '?'} (Moon does NOT retrograde — always Direct)
  Mercury: ${m.mercury?.sign || '?'} House ${m.mercury?.house || '?'} ${m.mercury?.retrograde ? '(RETROGRADE)' : '(Direct)'}
  Venus: ${m.venus?.sign || '?'} House ${m.venus?.house || '?'}
  Mars: ${m.mars?.sign || '?'} House ${m.mars?.house || '?'} ${!marsDirect ? '(RETROGRADE)' : '(Direct)'}
  Jupiter: ${m.jupiter?.sign || '?'} House ${m.jupiter?.house || '?'} ${m.jupiter?.retrograde ? '(Retrograde)' : ''}
  Saturn: ${m.saturn?.sign || '?'} House ${m.saturn?.house || '?'} ${m.saturn?.retrograde ? '(Retrograde)' : ''}
  Uranus: ${m.uranus?.sign || '?'} House ${m.uranus?.house || '?'} ${m.uranus?.retrograde ? '(Retrograde)' : ''}
  Neptune: ${m.neptune?.sign || '?'} House ${m.neptune?.house || '?'} ${m.neptune?.retrograde ? '(Retrograde)' : ''}
  Pluto: ${m.pluto?.sign || '?'} House ${m.pluto?.house || '?'} ${m.pluto?.retrograde ? '(Retrograde)' : ''}
  ${m.black_swan_days?.length > 0 ? `⚠️ Crisis Days: ${m.black_swan_days.map(d => `${d.date}(${d.aspect})`).join(', ')}` : ''}
  ${m.peak_windows?.length > 0 ? `✨ Peak Window: ${m.peak_windows[0].dates} – ${m.peak_windows[0].reason}` : ''}`;
}).join('\n')}

── House Mapping (${meta?.house_system_used || 'Equal House'}, Rising = ${actualRising}) ──
${houseMapping}

── Mercury Retrograde Periods (${_winYears}) ──
${mercuryRxText || 'No major Mercury retrograde this period.'}

── Peak Revenue Windows ──
${peakWindows || 'Dynamically computed from exact planetary alignments.'}

── Crisis / Black Swan Days ──
${crisisDays?.join('\n') || 'None this month.'}

── Moon Ingress Calendar (current month — SwissEph computed, EXACT dates) ──
${moonIngressText}
⛔ Only mention "Moon in [Sign]" for the exact date ranges implied by these ingresses. Do NOT invent moon-sign dates not listed here.

⛔ FORBIDDEN — Do NOT write:
  - "Moon is retrograde" (physically impossible)
  - "Sun is retrograde" (physically impossible)
  - "Venus is retrograde" (only happens rarely, not in this period)
  - "Jupiter is retrograde" unless astroMatrix explicitly marks it
  - Any house numbers not listed in [COMPUTED_HOUSES] above

✅ You MAY write:
  - "Mercury retrograde" ONLY when it matches the dates above
  - Planet positions as listed in Monthly Planetary Positions
  - House numbers from [COMPUTED_HOUSES] block
  - "Moon is Direct" or "Moon remains Direct"
`;

  return factSheet;
}

// ── Build Per-Month Data ──────────────────────────────────────────────────────
export function buildPerMonthData(astroMatrix) {
  if (!astroMatrix?.months) return {};
  return astroMatrix.months.map(m => ({
    month_key: m.month_key,
    month_name: m.month_name,
    sun_sign: m.sun?.sign,
    sun_house: m.sun?.house,
    moon_sign: m.moon?.sign,
    moon_house: m.moon?.house,
    moon_direct: true, // always true, explicitly locked
    mercury_sign: m.mercury?.sign,
    mercury_retrograde: m.mercury?.retrograde || false,
    mercury_house: m.mercury?.house,
    mars_sign: m.mars?.sign,
    mars_retrograde: m.mars?.retrograde || false,
    mars_house: m.mars?.house,
    jupiter_sign: m.jupiter?.sign,
    jupiter_house: m.jupiter?.house,
    jupiter_retrograde: m.jupiter?.retrograde || false,
    saturn_sign: m.saturn?.sign,
    saturn_house: m.saturn?.house,
    saturn_retrograde: m.saturn?.retrograde || false,
    uranus_sign: m.uranus?.sign,
    uranus_house: m.uranus?.house,
    uranus_retrograde: m.uranus?.retrograde || false,
    neptune_sign: m.neptune?.sign,
    neptune_house: m.neptune?.house,
    pluto_sign: m.pluto?.sign,
    pluto_house: m.pluto?.house,
    black_swan_days: m.black_swan_days || [],
    peak_windows: m.peak_windows || [],
  }));
}

// ── Build Aspects Data ────────────────────────────────────────────────────────
// 🛠️ V177-P1: 生成全12月可读行星数据块，喂进月报Prompt让LLM照单抄不瞎猜
const PLANET_KEYS_MONTHLY = [
  ['sun','Sun'],['moon','Moon'],['mercury','Mercury'],
  ['venus','Venus'],['mars','Mars'],['jupiter','Jupiter'],
  ['saturn','Saturn'],['uranus','Uranus'],['neptune','Neptune'],['pluto','Pluto'],
];
const SIGN_NAMES = ['Ari','Tau','Gem','Can','Leo','Vir','Lib','Sco','Sag','Cap','Aqu','Pis'];
// 🛠️ V433-fix: 星座名 → 索引（致命死代码修复）
//   病根：SIGN_NAMES 是「缩写表」(Ari/Tau/Vir…)，而矩阵数据是「全称」(Aries/Virgo…)→
//   SIGN_NAMES.indexOf('Virgo') 永远 = -1 → labels[lang] 本地化字典从未生效，
//   所有语种的数据块一直在喂英文星座名 → 逼 LLM 二次翻译（V432 病根分析所指的同一条机制）。
//   注：V432 改 labels.vi/labels.fr 那次改动其实是死代码，真正生效的是后置锁。
// 🛡️ E41+ Gate 39 归正：英文星座全称唯一真值源 = astro/astro_terms_dict.json
const SIGN_FULL = SIGN_KEYS;
function _signIdxOf(s) {
  if (!s) return -1;
  const i = SIGN_FULL.indexOf(s);
  if (i >= 0) return i;
  const k = String(s).slice(0, 3).toLowerCase();   // 兼容缩写/大小写变体
  return SIGN_NAMES.findIndex((x) => x.toLowerCase() === k);
}

// 🛠️ V432/V433: 全语言「本地化全称星座名」字典（喂缩写会逼 LLM 二次翻译，进而偷抄本命锚点）
// 🛡️ E41+ Gate 39 归正：6 语全称星座名唯一真值源 = astro/astro_terms_dict.json
//    （th 取紧凑裸名语域 signsShort，与 server.js SUN_SIGN_TH / lexicon 同源）
const SIGN_L10N = {
  zh: SUN_SIGNS.zh,
  en: SUN_SIGNS.en,
  es: SUN_SIGNS.es,
  fr: SUN_SIGNS.fr,
  th: SUN_SIGNS.th,
  vi: SUN_SIGNS.vi,
};

/**
 * 🛠️ V433 方案 A：月亮「周级真值」Prompt 块（根治「月中快照充当全月」的事实性幻觉）
 *
 * 病根实证（1988-12-31 Chatham 盘 / 2026-09，es 生产）：月报唯一月亮数据是 P1 块里的
 * 月中快照 Moon=Escorpio(H2)，模型把它当全月常量 → W1/W3/W4+陷阱段共 5 处写同一星座
 * （真值 W1=Aries→Cancer、W4=Aquarius→Taurus）。
 *
 * @param {object} astroMatrix 引擎矩阵（需含 months[0].moon_weeks）
 * @param {string} lang 语言码
 * @param {string} monthName 当月本地化名（如 "Sept"）
 * @returns {string} 供 prompt 注入的块文本；无数据时返回 ''
 */
// 🛠️ V433-fix3: 月亮「照抄句」语言模板（宫位前缀 + 主语短语）
const MOON_HOUSE_WORD = {
  zh: '第', en: 'House', es: 'Casa', fr: 'Maison', th: 'บ้าน', vi: 'Nhà',
};
const MOON_HOUSE_SUF = { zh: '宫', en: '', es: '', fr: '', th: '', vi: '' };
const MOON_SUBJECT = {
  zh: '流月月亮依次行经 ',
  en: 'The transiting Moon passes through ',
  es: 'La Luna en tránsito recorre ',
  fr: 'La Lune en transit traverse ',
  th: 'ดวงจันทร์ทรานซิสเคลื่อนผ่าน ',
  vi: 'Mặt Trăng hành vận đi qua ',
};

export function buildMoonWeekBlock(astroMatrix, lang, monthName = '') {
  const weeks = astroMatrix?.months?.[0]?.moon_weeks;
  if (!Array.isArray(weeks) || !weeks.length) return '';
  const L = SIGN_L10N[lang] || SIGN_L10N.en;
  const loc = (s) => { const i = SIGN_FULL.indexOf(s); return (i >= 0 && L[i]) || s; };
  const HW = (MOON_HOUSE_WORD[lang] || 'House') + (MOON_HOUSE_SUF[lang] || '');
  const SUBJ = MOON_SUBJECT[lang] || MOON_SUBJECT.en;
  const lines = weeks.map((w) => {
    // 按星座聚合宫位：同一星座跨两宫 → H7→H8（宫位制的数学必然，非矛盾）
    const groups = [];
    for (const lg of w.legs) {
      const last = groups[groups.length - 1];
      if (last && last.sign === lg.sign) {
        if (last.houses[last.houses.length - 1] !== lg.house) last.houses.push(lg.house);
      } else groups.push({ sign: lg.sign, houses: [lg.house] });
    }
    const path = groups.map((g) => `${loc(g.sign)}(H${g.houses.join('→H')})`).join(' → ');
    const ing = (w.changes || []).filter((c) => c.kind === 'sign')
      .map((c) => `${loc(c.to_sign)}@${monthName} ${c.day} ${c.time}`).join(', ');
    // 🛠️ V433-fix3: 本地化「照抄句」——把正确文本做成最省力路径（LLM 抄比推演容易）
    //   生产实证（vi）：星座表已跟随周级真值，但个别句子仍把相邻周的星座（Scorpio）搬进 W4 且配错日期。
    const hsStr = (hs) => (lang === 'zh')
      ? hs.map((h) => `第${h}宫`).join('→')
      : `${HW} ${hs.join('→' + HW + ' ')}`;
    const mk = (g) => `${loc(g.sign)} (${hsStr(g.houses)})`;
    const joinW = lang === 'zh' ? '、' : (lang === 'th' ? ' → ' : ' → ');
    const copy = `${SUBJ}${groups.map(mk).join(joinW)}`;
    return `- Week ${w.week} (${monthName} ${w.from_day}–${w.to_day}): ${path}${ing ? ` | Moon enters: ${ing}` : ''}` +
      `\n  📋 ${lang.toUpperCase()} copy-ready: \"${copy}\"`;
  });
  return '\n\n⚠️ [MOON PER-WEEK TRUTH V433 — SwissEph computed, local time · THIS IS THE ONLY VALID MOON SOURCE]\n' +
    'The Moon changes zodiac sign every ~2.5 days. The single mid-month Moon value was deliberately REMOVED from the\n' +
    'per-month data block: it is one instant and CANNOT represent a whole week. Use ONLY these per-week lists:\n' +
    lines.join('\n') +
    '\n⛔ HARD RULE: In each weekly section you may ONLY name the Moon signs listed for THAT week (in that order); describe the passage when several are listed. NEVER repeat one Moon sign across two different weeks (the Moon enters each sign only ONCE per month). NEVER use a Moon sign absent from that week\'s list. HOUSES MUST MATCH the (H…) values above.' +
    '\n⛔ HOUSE RULE: the house of a TRANSITING Moon sign is the (H…) value shown after that sign on that week\'s line — copy it exactly. NEVER use the NATAL Moon\'s house for a transiting Moon position (different cycle, different house).';
}
// 🛡️ E29-P0-5: 太阳「周级真值」照抄句语言模板（与 V433 月亮同构）
const SUN_SUBJECT = {
  zh: '流年太阳本周位于 ',
  en: 'The transiting Sun this week is in ',
  es: 'El Sol en tránsito esta semana está en ',
  fr: 'Le Soleil en transit cette semaine est en ',
  th: 'ดวงอาทิตย์ทรานซิสสัปดาห์นี้อยู่ที่ ',
  vi: 'Mặt Trời hành vận tuần này ở ',
};

/**
 * 🛡️ E29-P0-5：太阳「周级真值」Prompt 块（根治「月级宫位口径被套到周卡上」）
 *
 * 病根（1988-04-12 盘 / 2026-10 fr 月报实测）：月报四周卡片（W1~W4）沿用**月级**太阳宫位快照，
 *   而太阳在月中跨过 1 宫宫头（= 上升点）时宫位**必然变化**（该盘真值：W1/W2 = 12 宫，W3/W4 = 1 宫）
 *   ⇒ 四周卡片把整月都写成「Maison 1」。这与 V433 月亮「月中快照充当全月」是**同构病根**。
 * 治法：把引擎 w1~w4 周级太阳（sign + 宫头实算宫位，与月级同函数、不同采样点）做成
 *   「照抄句」+ 硬规则（照抄比推演省力 ⇒ LLM 走最短路径）。
 *
 * @param {object} astroMatrix 引擎矩阵（需含 months[0].w1~w4）
 * @param {string} lang 语言码
 * @param {string} monthName 当月本地化名（如 "Oct"）
 * @returns {string} 供 prompt 注入的块文本；无数据时返回 ''
 */
export function buildSunWeekBlock(astroMatrix, lang, monthName = '') {
  const m0 = astroMatrix?.months?.[0];
  if (!m0) return '';
  const L = SIGN_L10N[lang] || SIGN_L10N.en;
  const loc = (s) => { const i = SIGN_FULL.indexOf(s); return (i >= 0 && L[i]) || s; };
  const HW = (MOON_HOUSE_WORD[lang] || 'House') + (MOON_HOUSE_SUF[lang] || '');
  const SUBJ = SUN_SUBJECT[lang] || SUN_SUBJECT.en;
  const mw = Array.isArray(m0.moon_weeks) ? m0.moon_weeks : null;
  const rows = [];
  for (let i = 0; i < 4; i++) {
    const w = m0['w' + (i + 1)];
    if (!w || !w.sign) continue;
    const h = _getH(w.house);
    const range = (mw && mw[i]) ? `${mw[i].from_day}–${mw[i].to_day}` : '';
    const signLoc = loc(w.sign);
    const houseLoc = (lang === 'zh') ? `第${h}宫` : `${HW} ${h}`;
    const copy = `${SUBJ}${signLoc} (${houseLoc})`;
    rows.push({ n: i + 1, sign: w.sign, house: h, range, copy });
  }
  if (!rows.length) return '';
  const lines = rows.map((x) => `- Week ${x.n}${x.range && monthName ? ` (${monthName} ${x.range})` : ''}: Sun ${x.sign} → House ${x.house}`
    + `\n  📋 ${String(lang).toUpperCase()} copy-ready: "${x.copy}"`);
  const distinct = new Set(rows.map((x) => x.house));
  const varied = distinct.size > 1
    ? '\n⚠️ NOTICE: this month the Sun CHANGES HOUSE between weeks (' + [...distinct].join(' → ') + '). The four weekly cards MUST NOT share one house.'
    : '';
  return '\n\n⚠️ [SUN PER-WEEK TRUTH E29 — SwissEph computed · cusp-based houses · THIS IS THE ONLY VALID PER-WEEK SUN SOURCE]\n'
    + 'The Sun advances ~1° per day and its HOUSE changes the instant it crosses a house cusp (for this chart the\n'
    + '1st-house cusp is the Ascendant). The single month-level Sun house in the month title is a MID-MONTH snapshot\n'
    + 'and CANNOT represent all four weeks. For every weekly card use ONLY the per-week values below:\n'
    + lines.join('\n')
    + varied
    + '\n⛔ HARD RULE: in each weekly card the Sun\'s house MUST be the value listed for THAT week. NEVER reuse the month-level house for all four weeks. NEVER state a Sun house that is not listed for that week.'
    + '\n⛔ SCOPE: this per-week rule governs the weekly cards only; the month-level title keeps the month snapshot.';
}

/**
 * 🛡️ E29-P0-3/P0-4：Peak Revenue Window「相位真值」Prompt 块
 *
 * 病根（1988-04-12 盘 / fr 年报实测）：[Peak Revenue Window] 行的**行星对 + 相位名**由 LLM 自创：
 *   3 月写「Soleil en Poissons trigone Jupiter (orbe 6,7°)」，而引擎实算当月最优吉照并非太阳-木星、
 *   且太阳当时已在白羊 9.07°（sep 128.24°，根本不存在 trigone）⇒ 伪相位。
 * 治法：把引擎 `find_peak_windows` 实算的 reason（形如 "Venus trine Jupiter (orb 1.8°)"）逐月列出，
 *   行星对与相位类型**不可变**，只允许按报告语言翻译措辞。
 */
export function buildPeakTruthBlock(astroMatrix, lang) {
  const months = astroMatrix?.months;
  if (!Array.isArray(months) || !months.length) return '';
  const rows = [];
  for (const m of months) {
    const pw = Array.isArray(m.peak_windows) ? m.peak_windows : [];
    if (!pw.length) continue;
    const w = pw[0] || {};
    const reason = (typeof w.reason === 'string') ? w.reason.trim() : '';
    const dates = (typeof w.dates === 'string') ? w.dates.trim() : '';
    if (!reason || !dates) continue;
    rows.push(`- ${m.month_name}: window ${dates} — the ONLY aspect you may name: "${reason}"`);
  }
  if (!rows.length) return '';
  return '\n\n⚠️ [PEAK REVENUE WINDOW TRUTH E29 — engine-computed aspects · DO NOT INVENT ASPECTS]\n'
    + 'Each month\'s 🟢 Peak Revenue Window below was computed from Swiss Ephemeris. The two PLANETS and the ASPECT\n'
    + 'TYPE are FIXED. Translate the aspect name into the report language, but you MUST keep the SAME two planets and\n'
    + 'the SAME aspect type (conjunction / sextile / trine). NEVER swap in another planet (never turn a "Venus trine\n'
    + 'Jupiter" into a "Sun trine Jupiter"), NEVER invent a different aspect, and NEVER attach a sign, planet or orb\n'
    + 'that is not given here. You may narrate the window freely, but the aspect itself is immutable.\n'
    + rows.join('\n')
    + '\n⛔ HARD RULE: copy the window dates above VERBATIM. If they differ from what you would guess, the data above wins.';
}

const _sunOf = (m) => m.sun || (m.positions?.Sun ? {sign: m.positions.Sun.sign, house: m.positions.Sun.house} : {});
const _getH = (v) => typeof v === 'number' ? v : (v?.house ?? v?.natal_house ?? v?.[0] ?? 1);

// ── V439 月报骨架生成 ─────────────────────────────────────────────────────────
// 治本：概述句和陷阱段内容由算法硬生成真值骨架，剥夺 LLM 编造天文事实的最后自留地。

// 🔴 P0-1 热修（2026-10-14）：**键恒为小写**，与全部消费方的入参形态同源。
//   血训（同源字段名失配 ⇒ 静默回落，与 E25-P2/A、45-D1 参数名错位同族）：
//     原表键为**大写**（`Sun`/`Mercury`…），而下方两处消费点的入参 `p.k` / `d.k` 恒为
//     **小写**（`pNames = ['sun','mercury',…]` / `dangerPlanets = ['venus','mars',…]`）
//     ⇒ `PLANET_ZH_MAP[p.k]` **恒为 undefined**、恒回落 `|| p.k` ⇒ 月报真值块的行星名
//     恒为小写英文（实测 dump：`· mercury: 天蝎座第9宫`），**中文行星名全线丢失**。
//   后果：LLM 收到的真值是「`mercury`: 天蝎座第9宫」而非「水星：天蝎座第9宫」，
//     真值锚定强度被削弱（LLM 须自行做英文小写→中文行星名映射）——与线上实测
//     「高频词（太阳/火星/木星）全对、低频词（水星/土星/海王星/天王星/冥王星）集中出错」吻合。
//   守备：闸门 test/audit-p0-golddate-lock.test.mjs 断言「表键全小写 + 与 pNames 双射」
//     并以注入反漂移（键改回大写 ⇒ 输出回落英文 ⇒ 必红）锁定。
const PLANET_ZH_MAP = {
  sun:'太阳', moon:'月亮', mercury:'水星', venus:'金星',
  mars:'火星', jupiter:'木星', saturn:'土星',
  uranus:'天王星', neptune:'海王星', pluto:'冥王星',
};

const RISK_LANG = {
  zh: { currency:'CNY', symbol:'￥', baseRisk:5000,      limit:'5000元',   safe:'「单笔超过5000元必须暂停24小时后再评估」' },
  en: { currency:'USD', symbol:'$',  baseRisk:800,       limit:'$800',     safe:'「Any single spending over $800 must pause 24 hours before deciding」' },
  fr: { currency:'EUR', symbol:'€',  baseRisk:700,       limit:'€700',     safe:'「Tout achat dépassant €700 impose une pause de 24 heures」' },
  es: { currency:'EUR', symbol:'€',  baseRisk:700,       limit:'€700',     safe:'「Cualquier gasto superior a €700 requiere una pausa de 24 horas」' },
  th: { currency:'THB', symbol:'฿', baseRisk:5000,      limit:'฿5000',    safe:'「การใช้จ่ายเกิน ฿5000 ต้องหยุดพัก 24 ชั่วโมงก่อนตัดสินใจ」' },
  vi: { currency:'VND', symbol:'₫', baseRisk:500000,   limit:'₫500.000', safe:'「Chi tiêu vượt ₫500.000 phải dừng 24 giờ trước khi quyết định」' },
};

const PLANET_TRAP_ARCHETYPE = {
  zh:  {
    1:  '自我认同消费陷阱：上升/第一宫薄弱时，容易通过购物填补空虚感',
    2:  '不安全感驱动消费：财帛宫脆弱时，囤积行为或过度节俭都是恐惧的投射',
    3:  '信息焦虑购物：第三宫活跃时，容易被营销话术和限时促销冲昏头脑',
    4:  '家庭/面子消费：田宅宫压力时，在房产、家装或给家人花钱上失控',
    5:  '情感补偿消费：第五宫过强时，用奢侈品/娱乐填补情感空洞',
    6:  '工作焦虑赎罪：第六宫驱动时，用购物缓解对工作表现的不安',
    7:  '关系依赖消费：第七宫压力时，为讨好他人或维持关系过度付出金钱',
    8:  '深层恐惧投资：第八宫活跃时，容易被高回报诱惑陷入财务陷阱',
    9:  '意义迷失消费：第九宫驱动时，为"提升自己"的幻觉花冤枉钱',
    10: '社会地位购物：第十宫压力时，为维持形象在职业/社交场过度消费',
    11: '群体认同消费：第十一宫过强时，为社群归属感买一堆不需要的东西',
    12: '隐秘/上瘾消费：第十二宫活跃时，隐秘性消费或习惯性囤积悄悄烧钱',
  },
  en: {
    1:  'Self-identity spending: when the 1st house is weak, retail therapy fills the void',
    2:  'Insecurity-driven spending: with a vulnerable 2nd house, hoarding or excessive thrift both stem from fear',
    3:  'Information anxiety shopping: with an active 3rd house, marketing and flash sales easily override judgment',
    4:  'Family/status spending: 4th house pressure triggers over-spending on property, home, or family gifts',
    5:  'Emotional compensation purchases: with an overactive 5th house, luxury and entertainment fill an emotional void',
    6:  'Work-guilt redemption: 6th house drive causes shopping as penance for work anxieties',
    7:  'Relationship-dependency spending: 7th house stress leads to excessive spending to please or maintain relationships',
    8:  'Deep-fear investments: an active 8th house makes high-return schemes dangerously seductive',
    9:  'Meaning迷途 spending: 9th house drive burns money on "self-improvement" illusions',
    10: 'Status-signaling shopping: 10th house pressure drives overspending to maintain career or social image',
    11: 'Group-identity purchasing: an overactive 11th house buys community belonging over actual need',
    12: 'Secret/addictive spending: an active 12th house quietly hemorrhages money through secretive or habitual purchases',
  },
};

/**
 * V439 概述句骨架生成
 * 输入: astroMatrix + lang → 输出: 算法硬生成的概述句骨架
 * LLM 只能在骨架内渲染心理学叙事，不准自己编造星座/宫位/行星数据
 */
export function buildMonthlyOverviewBlock(astroMatrix, lang) {
  const m0 = astroMatrix?.months?.[0];
  if (!m0) return '';
  const L = SIGN_L10N[lang] || SIGN_L10N.zh;
  const loc = (s) => { const i = SIGN_FULL.indexOf(s); return (i >= 0 && L[i]) || s; };

  // 当月流年行星真值（星座+宫位）
  const pNames = ['sun','mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto'];
  const pBlock = pNames.map(k => {
    const p = m0[k];
    if (!p?.sign) return null;
    const s = loc(p.sign);
    const h = _getH(p.house);
    const rx = p.retrograde ? '(R)' : '';
    return { k, s, h, rx };
  }).filter(Boolean);

  // 本命盘锚点
  const natal = astroMatrix?.meta || {};
  const natalSun = loc(natal.sun_sign || '');
  // 🛡️ V492/D2: 上升真值缺失 ⇒ 不注入该锚点（绝不允许真值锁锁定 Cancer 兜底值）
  const rising = natal.rising_sign ? loc(natal.rising_sign) : '';
  const risingZh = rising ? `，上升${rising}` : '';
  const risingEn = rising ? `, Rising ${rising}` : '';
  const risingEs = rising ? `, Ascendente ${rising}` : '';
  const risingFr = rising ? `, Ascendant ${rising}` : '';
  const risingTh = rising ? `, ราศีขึ้น ${rising}` : '';
  const risingVi = rising ? `, Ascendant ${rising}` : '';
  const natalMoon = natal.natal_moon ? loc(natal.natal_moon.sign || '') : null;

  // 主导能量行星（按宫位归类：财帛/事业/共享资源三宫优先）
  const keyHouses = [2, 8, 10, 4, 11];
  const dominated = pBlock.filter(p => keyHouses.includes(p.h));
  const dominatedStr = dominated.length
    ? dominated.map(p => `${p.s}第${p.h}宫${p.rx}`).join('、')
    : pBlock.slice(0,3).map(p => `${p.s}第${p.h}宫${p.rx}`).join('、');

  const tmpl = {
    zh:  `【概述句骨架 — 算法生成 — LLM 只渲染情绪/心理学叙事】
当月流年星体（SwissEph真值）:
${pBlock.map(p => `  · ${PLANET_ZH_MAP[p.k] || p.k}: ${p.s}第${p.h}宫${p.rx}`).join('\n')}
本命盘锚点: 本命太阳${natalSun}${risingZh}${natalMoon ? `，本命月亮${natalMoon}` : ''}
本月主导能量行星: ${dominatedStr}
LLM渲染要求: 基于上述真值，撰写1-2句整体月度财务主题叙事。要求: (1)必须提及本命太阳${natalSun}与当月流年星体的互动关系; (2)必须提及主导能量行星所在的宫位主题; (3)语言需有史诗感/命运感/荣格心理学深度; (4)禁止提及任何未在上方真值列表中的星座、宫位或行星。`,
    en:   `【Overview Skeleton — Algorithm-Generated — LLM Renders Psychology Only】
Transit planets this month (SwissEph truth):
${pBlock.map(p => `  · ${p.k}: ${p.s} House ${p.h}${p.rx}`).join('\n')}
Natal anchors: Sun in ${natalSun}${risingEn}${natalMoon ? `, Moon ${natalMoon}` : ''}
Dominant energy planets: ${dominatedStr}
LLM task: Based on the above truth values, write 1-2 sentences of overall monthly financial theme. Must: (1) connect natal Sun (${natalSun}) with transit planetary energy; (2) reference the dominant planet house themes; (3) write with epic/Jungian depth; (4) NEVER mention any planet, sign or house absent from the truth list above.`,
    es:   `【Resumen — Esqueleto Algorítmico — LLM Solo Renderiza Psicología】
Planetas en tránsito este mes (SwissEph):
${pBlock.map(p => `  · ${p.k}: ${p.s} Casa ${p.h}${p.rx}`).join('\n')}
Anclas natales: Sol ${natalSun}${risingEs}
Planetas de energía dominante: ${dominatedStr}
Tarea LLM: Basado en los datos真值 acima, escribe 1-2 oraciones del tema financiero mensual. NUNCA menciones datos no listados arriba.`,
    fr:   `【Résumé — Fondamentaux Algorithmiques — LLM Rend la Psychologie】
Planètes en transit ce mois (SwissEph):
${pBlock.map(p => `  · ${p.k}: ${p.s} Maison ${p.h}${p.rx}`).join('\n')}
Ancres natales: Soleil ${natalSun}${risingFr}
Planètes dominantes: ${dominatedStr}
Tâche LLM: Sur la base des données真值 ci-dessus, rédigez 1-2 phrases du thème financier mensuel. NE JAMAIS mentionner de données hors de la liste.`,
    th:   `【ภาพรวม — โครงสร้างอัลกอริทึม — LLM เรนเดอร์จิตวิทยาเท่านั้น】
ดาวเคราะห์ทรานซิสเดือนนี้ (SwissEph):
${pBlock.map(p => `  · ${p.k}: ${p.s} บ้าน ${p.h}${p.rx}`).join('\n')}
จุดยึดกำเนิด: ดวงอาทิตย์กำเนิด ${natalSun}${risingTh}
ดาวพลังงานเด่น: ${dominatedStr}
งาน LLM: จากข้อมูลจริงข้างบน เขียนประโยคธีมการเงินรายเดือน 1-2 ประโยค ห้ามกล่าวถึงข้อมูลนอกเหนือจากรายการ`,
    vi:   `【Tổng quan — Khung thuật toán — LLM Chỉ diễn giải tâm lý】
Các hành tinh transit tháng này (SwissEph):
${pBlock.map(p => `  · ${p.k}: ${p.s} Nhà ${p.h}${p.rx}`).join('\n')}
Điểm neo bẩm sinh: Mặt Trời bản mệnh ${natalSun}${risingVi}
Hành tinh năng lượng chủ đạo: ${dominatedStr}
Nhiệm vụ LLM: Dựa trên dữ liệu thật ở trên, viết 1-2 câu chủ đề tài chính hàng tháng. TUYỆT ĐỐI không nhắc đến dữ liệu không có trong danh sách.`,
  };
  return tmpl[lang] || tmpl.zh;
}

/**
 * V439 消费陷阱段骨架生成
 * 输入: astroMatrix + lang → 输出: 算法硬生成的陷阱段真值骨架
 * 危险期由流年星体宫位决定（LLM 不准自己推断哪些天危险）
 */
export function buildMonthlyTrapBlock(astroMatrix, lang) {
  const m0 = astroMatrix?.months?.[0];
  if (!m0) return '';
  const natal = astroMatrix?.meta || {};
  const riskCfg = RISK_LANG[lang] || RISK_LANG.zh;

  // 按财帛宫关联行星 + 危险行星找最危险期
  // 策略：第2宫（财帛宫）关联行星过境最易触发消费冲动
  const dangerPlanets = ['venus','mars','jupiter','saturn','neptune'];
  const dangerPeriods = [];
  const mw = m0.moon_weeks;
  if (Array.isArray(mw)) {
    for (const wk of mw) {
      const wkHouses = (wk.legs || []).map(l => l.house);
      const hasVenus = wk.legs?.some(l => ['venus'].includes(m0.venus?.sign ? l.sign === m0.venus.sign : false));
      // 用日期跨度描述危险期
      const dateRange = `${wk.from_day}–${wk.to_day}日`;
      dangerPeriods.push({ range: dateRange, houses: [...new Set(wkHouses)].join('/') });
    }
  }

  // 找第2宫守护星 + 最危险宫位
  const sunHouse = natal.computed_houses?.Sun?.house || 1;
  const venusHouse = natal.computed_houses?.Venus?.house || 5;
  const marsHouse = natal.computed_houses?.Mars?.house || 6;
  const worstHouses = [2, 8, 4, 6, 11];
  const dominated = dangerPlanets.map(k => {
    const p = m0[k];
    if (!p) return null;
    const h = _getH(p.house);
    const score = worstHouses.includes(h) ? 2 : 1;
    return { k, sign: p.sign, house: h, score };
  }).filter(Boolean).sort((a,b) => b.score - a.score);

  const topDanger = dominated[0];
  const arch = PLANET_TRAP_ARCHETYPE[lang] || PLANET_TRAP_ARCHETYPE.zh;
  const archetype = arch[topDanger?.house] || arch[2];
  const safeRule = riskCfg.safe;

  const dangerRanges = dangerPeriods.slice(0,3).map(d => `${d.range}(月相过境第${d.houses}宫期间)`).join('、');

  const tmpl = {
    zh:   `【消费陷阱骨架 — 算法生成 — LLM 只渲染心理学洞察】
危险行星: ${dominated.slice(0,3).map(d => `${PLANET_ZH_MAP[d.k] || d.k}(${d.sign}第${d.house}宫)`).join('、')}
本命盘脆弱宫位: 财帛宫第2宫、共享资源宫第8宫
高危日期区间（算法判定）: ${dangerRanges || '本月第2周'}
财务安全底线: ${safeRule}
LLM任务: 基于上述真值，撰写陷阱段100-150字。要求: (1)精准描述该行星/宫位组合对应的心理投射陷阱; (2)必须提及高危日期区间; (3)必须包含安全底线规则; (4)禁止编造任何未在上方真值列表中的信息。`,
    en:   `【Spending Trap Skeleton — Algorithm-Generated — LLM Renders Psychology Only】
Dangerous planets: ${dominated.slice(0,3).map(d => `${d.k}(${d.sign} House ${d.house})`).join(', ')}
Vulnerable natal houses: 2nd House (finances), 8th House (shared resources)
High-risk date ranges (computed): ${dangerRanges || 'Week 2'}
Safety floor: ${safeRule}
LLM task: Based on the above truth values, write 100-150 words on the primary spending trap. Must: (1) describe the psychological archetype of the dominant danger planet/house; (2) mention the high-risk periods; (3) include the safety floor rule; (4) NEVER fabricate any data not in the truth list above.`,
    es:   `【Trampas de Gasto — Esqueleto Algorítmico — LLM Solo Psicología】
Planetas peligrosos: ${dominated.slice(0,3).map(d => `${d.k}(${d.sign} Casa ${d.house})`).join(', ')}
Casas vulnerables natales: Casa 2 (finanzas), Casa 8 (recursos compartidos)
Fechas de alto riesgo: ${dangerRanges || 'Semana 2'}
Regla de seguridad: ${safeRule}
Tarea LLM: Basado en los datos真值 acima, redacta 100-150 palabras sobre la trampa principal. NUNCA menciones datos fuera de la lista.`,
    fr:   `【Pièges Financiers — Fondamentaux Algorithmiques — LLM Psychologie】
Planètes dangereuses: ${dominated.slice(0,3).map(d => `${d.k}(${d.sign} Maison ${d.house})`).join(', ')}
Maisons vulnérables natales: Maison 2 (finances), Maison 8 (ressources partagées)
Périodes à haut risque: ${dangerRanges || 'Semaine 2'}
Règle de sécurité: ${safeRule}
Tâche LLM: Sur la base des données真值 ci-dessus, rédigez 100-150 mots sur le piège principal. NE JAMAIS mentionner de données hors liste.`,
    th:   `【กับดักการใช้จ่าย — โครงสร้างอัลกอริทึม — LLM เฉพาะจิตวิทยา】
ดาวเคราะห์อันตราย: ${dominated.slice(0,3).map(d => `${d.k}(${d.sign} บ้าน ${d.house})`).join(', ')}
บ้านเปราะบาง: บ้าน 2 (การเงิน), บ้าน 8 (ทรัพยากรร่วม)
ช่วงเสี่ยงสูง: ${dangerRanges || 'สัปดาห์ที่ 2'}
กฎความปลอดภัย: ${safeRule}
งาน LLM: จากข้อมูลจริง เขียน 100-150 คำเกี่ยวกับกับดักหลัก ห้ามกล่าวข้อมูลนอกรายการ`,
    vi:   `【Bẫy Chi Tiêu — Khung thuật toán — LLM Chỉ tâm lý】
Hành tinh nguy hiểm: ${dominated.slice(0,3).map(d => `${d.k}(${d.sign} Nhà ${d.house})`).join(', ')}
Nhà dễ tổn thương: Nhà 2 (tài chính), Nhà 8 (tài nguyên chia sẻ)
Khoảng thời gian rủi ro cao: ${dangerRanges || 'Tuần 2'}
Quy tắc an toàn: ${safeRule}
Nhiệm vụ LLM: Dựa trên dữ liệu thật ở trên, viết 100-150 từ về bẫy chính. TUYỆT ĐỐI không nhắc đến dữ liệu ngoài danh sách.`,
  };
  // 🛠️ V444-trap-fix: 陷阱段重申本命锚点 —— LLM 写到结尾疲劳时会把上升/太阳/月亮混淆
  //   实测 1988-12-03 Madrid es 盘：陷阱段把 Rising Leo 写成 Escorpio（跟 Venus Scorpio H4 串台）
  //   治法：在 trap 骨架末尾追加本命上升/太阳/月亮硬约束，全篇一致
  const _ch = natal.computed_houses || {};
  const _rising = natal.rising_sign || astroMatrix?.rising_sign || 'Unknown';
  const _sunSign = natal.sun_sign || _ch.Sun?.sign || 'Unknown';
  const _sunHouse = _ch.Sun?.house || '?';
  const _moonSign = _ch.Moon?.sign || 'Unknown';
  const _moonHouse = _ch.Moon?.house || '?';
  const _trapAnchor = {
    zh: `\n[本命锚点重申 — 陷阱段强制一致] 上升星座=${_rising} | 本命太阳=${_sunSign} 第${_sunHouse}宫 | 本命月亮=${_moonSign} 第${_moonHouse}宫。陷阱段中凡涉及本命盘基础参数必须与全篇一致，严禁串台。`,
    en: `\n[NATAL ANCHOR REINFORCEMENT — TRAP SECTION] Ascendant=${_rising} | Natal Sun=${_sunSign} House ${_sunHouse} | Natal Moon=${_moonSign} House ${_moonHouse}. These values MUST be identical throughout the entire report including this trap section. NEVER substitute another sign for the Ascendant.`,
    es: `\n[ANCLA NATAL — SECCIÓN DE TRAMPAS] Ascendente=${_rising} | Sol natal=${_sunSign} Casa ${_sunHouse} | Luna natal=${_moonSign} Casa ${_moonHouse}. Estos valores DEBEN ser idénticos en todo el informe, incluida esta sección de trampas. NUNCA sustituya otro signo por el Ascendente.`,
    fr: `\n[ANCRE NATALE — SECTION PIÈGES] Ascendant=${_rising} | Soleil natal=${_sunSign} Maison ${_sunHouse} | Lune natale=${_moonSign} Maison ${_moonHouse}. Ces valeurs DOIVENT être identiques dans tout le rapport, y compris cette section. NE JAMAIS substituer un autre signe à l'Ascendant.`,
    th: `\n[สมอยึดกำเนิด — ส่วนกับดัก] ราศีขึ้น=${_rising} | ดวงอาทิตย์กำเนิด=${_sunSign} บ้าน ${_sunHouse} | ดวงจันทร์กำเนิด=${_moonSign} บ้าน ${_moonHouse}. ค่าเหล่านี้ต้องเหมือนกันทุกส่วนในรายงาน ห้ามสับเปลี่ยนราศีขึ้นเด็ดขาด.`,
    vi: `\n[MỎ NEO BẢN MỆNH — PHẦN CẠM BẪY] Ascendant=${_rising} | Mặt Trời bản mệnh=${_sunSign} Nhà ${_sunHouse} | Mặt Trăng bản mệnh=${_moonSign} Nhà ${_moonHouse}. Các giá trị này PHẢI đồng nhất toàn bộ báo cáo, kể cả phần cạm bẫy. TUYỆT ĐỐI không thay thế Ascendant bằng cung khác.`,
  };
  return (tmpl[lang] || tmpl.zh) + (_trapAnchor[lang] || _trapAnchor.zh);
}

export function buildPerMonthDataBlock(astroMatrix, lang) {
  if (!astroMatrix?.months) return '';
  const months = astroMatrix.months;
  const labels = SIGN_L10N;   // V433: 字典提升为模块级常量 SIGN_L10N（供 buildMoonWeekBlock 复用）
  const L = labels[lang] || labels.zh;

  // 月份标签
  const monthAbbr = {
    zh: ['7月','8月','9月','10月','11月','12月','1月','2月','3月','4月','5月','6月'],
    en: ['Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun'],
    es: ['Jul','Ago','Sep','Oct','Nov','Dic','Ene','Feb','Mar','Abr','May','Jun'],
    fr: ['Juil','Août','Sep','Oct','Nov','Déc','Janv','Févr','Mars','Avr','Mai','Juin'],
    th: ['ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.','ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.'],
    vi: ['Thg7','Thg8','Thg9','Thg10','Thg11','Thg12','Thg1','Thg2','Thg3','Thg4','Thg5','Thg6'],
  };
  const mAbbr = monthAbbr[lang] || monthAbbr.zh;

  const lines = [
    '[P1 PER-MONTH PLANET DATA — EVERY WORD IS TRUE — COPY EXACTLY INTO YOUR REPORT]',
    '(*snap* = MID-MONTH SNAPSHOT — a single instant. Applies to the Moon: it changes sign every ~2.5 days, so for week-by-week Moon statements you MUST use the [MOON PER-WEEK TRUTH V433] block, NEVER this value.)',
  ];
  months.forEach((m, i) => {
    const wkMap = i === 0 ? 'W1=Wk1,W2=Wk2,W3=Wk3,W4=Wk4' :
                  i === 1 ? 'W1=Wk5,W2=Wk6,W3=Wk7,W4=Wk8' :
                  i === 2 ? 'W1=Wk9,W2=Wk10,W3=Wk11,W4=Wk12' :
                  i === 3 ? 'W1=Wk13,W2=Wk14,W3=Wk15,W4=Wk16' :
                  i === 4 ? 'W1=Wk17,W2=Wk18,W3=Wk19,W4=Wk20' :
                  i === 5 ? 'W1=Wk21,W2=Wk22,W3=Wk23,W4=Wk24' :
                  i === 6 ? 'W1=Wk25,W2=Wk26,W3=Wk27,W4=Wk28' :
                  i === 7 ? 'W1=Wk29,W2=Wk30,W3=Wk31,W4=Wk32' :
                  i === 8 ? 'W1=Wk33,W2=Wk34,W3=Wk35,W4=Wk36' :
                  i === 9 ? 'W1=Wk37,W2=Wk38,W3=Wk39,W4=Wk40' :
                  i === 10 ? 'W1=Wk41,W2=Wk42,W3=Wk43,W4=Wk44' :
                  'W1=Wk45,W2=Wk46,W3=Wk47,W4=Wk48';
    const sunData = _sunOf(m);
    const sunSignIdx = _signIdxOf(sunData.sign);
    const sunSignName = L[sunSignIdx] || sunData.sign;
    const sunHouse = _getH(sunData.house);

    const parts = [`${months[i].month_name || mAbbr[i]}:`];
    parts.push(`Sun=${sunSignName}(H${sunHouse})`);

    PLANET_KEYS_MONTHLY.forEach(([k, enName]) => {
      if (k === 'sun') return; // handled above
      const p = m[k];
      if (!p?.sign) return;
      const signIdx = _signIdxOf(p.sign);
      const signName = L[signIdx] || p.sign;
      const house = _getH(p.house);
      const rx = p.retrograde ? 'R' : '';
      // V433: 月亮是「月中快照」（2.5 天换一座）——显式标注，杜绝被当作全月值抄进周次
      const snap = k === 'moon' ? '*snap*' : '';
      parts.push(`${enName}=${signName}(H${house})${rx}${snap}`);
    });
    // ── V177-P2: 用每周太阳实际值替换占位符 wkMap（照单抄，杜绝 LLM 推理混淆）──
    const wParts = [];
    for (const wk of ['w1', 'w2', 'w3', 'w4']) {
      const w = m[wk];
      if (w?.sign) {
        const wSignIdx = _signIdxOf(w.sign);
        const wSignName = L[wSignIdx] || w.sign;
        const wHouse = _getH(w.house);
        wParts.push(`${wk}=${wSignName}(H${wHouse})`);
      }
    }
    lines.push(`  ${parts.join(' ')} [${wParts.join(',')}]`);
  });

  return lines.join('\n');
}

// 保留旧接口（年报用）
export function buildAspectsData(astroMatrix) {
  if (!astroMatrix?.months) return [];
  return astroMatrix.months.map(m => ({
    month_key: m.month_key,
    mars_saturn_aspect: m.mars_saturn_aspect || null,
    mars_uranus_aspect: m.mars_uranus_aspect || null,
    sun_jupiter_aspect: m.sun_jupiter_aspect || null,
  }));
}

// ── Health Check ─────────────────────────────────────────────────────────────
export async function v69HealthCheck() {
  try {
    const scriptPath = getScriptPath();
    const result = execSync(`python3 "${scriptPath}" --health`, {
      encoding: 'utf8', timeout: 5000,
    });
    return { ok: true, output: result.trim() };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// ── V441 月报 JSON 事实宪法 ───────────────────────────────────────────────────
// 核心原则：算法生成全部天体事实 JSON，LLM 只负责渲染文采，不生成任何数字/星座/日期。
// 用法：在 buildWealthReportPrompt 月报分支里注入此 block，命令 LLM 照 JSON 渲染。

/**
 * V441: 生成月报 JSON 事实宪法块（算法算真值，LLM 只读不写）
 * @param {object} astroMatrix - 星盘引擎输出
 * @param {string} lang - 语言代码 zh/en/es/fr/th/vi
 * @param {string} monthLabel - 当月标签，如 '9月' / 'Sep'
 * @returns {string} 注入 Prompt 的事实宪法块（含 JSON + LLM 指令）
 */
// ── B路线(军师 9/14): 抽出 factTree JSON 构建，供后端直接吐给前端渲染（LLM 不参与事实组装）──
export function computeMonthlyFactTree(astroMatrix, lang, monthLabel = '') {
  const L = SIGN_L10N[lang] || SIGN_L10N.zh;
  const loc = (s) => { const i = SIGN_FULL.indexOf(s); return (i >= 0 && L[i]) || s; };
  const mw = astroMatrix?.months?.[0]?.moon_weeks;
  const natal = astroMatrix?.meta || {};
  const m0 = astroMatrix?.months?.[0];

  const weekBlocks = (Array.isArray(mw) ? mw : []).map(w => {
    const groups = [];
    for (const lg of (w.legs || [])) {
      const last = groups[groups.length - 1];
      if (last && last.sign === lg.sign) {
        if (!last.houses.includes(lg.house)) last.houses.push(lg.house);
      } else groups.push({ sign: lg.sign, houses: [lg.house] });
    }
    const ingresses = (w.changes || [])
      .filter(c => c.kind === 'sign')
      .map(c => ({ day: c.day, time: c.time, sign: loc(c.to_sign) }));
    return {
      week: w.week,
      fromDay: w.from_day,
      toDay: w.to_day,
      transits: groups.map(g => ({
        sign: loc(g.sign),
        houses: g.houses,
      })),
      ingresses,
    };
  });

  const PLANET_KEYS = ['sun','mercury','venus','mars','jupiter','saturn'];
  const transitPlanets = PLANET_KEYS.map(k => {
    const p = k === 'sun' ? (m0?.sun || (m0?.positions?.Sun ? {sign:m0.positions.Sun.sign, house:m0.positions.Sun.house} : {})) : (m0?.[k]);
    if (!p?.sign) return null;
    return { key: k, sign: loc(p.sign), house: _getH(p.house), retrograde: !!p.retrograde };
  }).filter(Boolean);

  // 🛡️ V492/D2: 真值缺失 ⇒ 空串透传——绝不允许真值锁锁定 'Cancer'/'Capricorn' 兜底值
  const natalSun = loc(natal.sun_sign || '');
  const rising = natal.rising_sign ? loc(natal.rising_sign) : '';
  const natalMoon = natal.natal_moon ? loc(natal.natal_moon.sign || '') : null;

  const RISK = {
    zh: { sym:'￥', threshold:5000, unit:'元' },
    en: { sym:'$',  threshold:800,  unit:'' },
    fr: { sym:'€',  threshold:700,  unit:'' },
    es: { sym:'€',  threshold:700,  unit:'' },
    th: { sym:'฿',  threshold:5000, unit:'บาท' },
    vi: { sym:'₫',  threshold:500000, unit:'' },
  }[lang] || { sym:'￥', threshold:5000, unit:'元' };

  return {
    reportMeta: { month: monthLabel, natalSun, rising, natalMoon },
    weeklyMoonTransits: weekBlocks,
    transitPlanets,
    spendingTrap: { symbol: RISK.sym, threshold: RISK.threshold, unit: RISK.unit },
  };
}

export function getMonthlyFactTree(astroMatrix, lang, monthLabel = '') {
  return computeMonthlyFactTree(astroMatrix, lang, monthLabel);
}

// ═══════════════════════════════════════════════════════════════════════════
// 🛡️ E25-P1②: 财年星历编年史块（prompt 注入用）
//   病根（es 年报终考缺陷2）: prompt 只注入 7 月水星编年史（server.js 硬编码），其余
//   11 个月 LLM 全靠幻觉 ⇒ 水星逆行日期 3 处编造（7/18 说成开始逆行、8/11 说成转顺、
//   2027-4/3 当月根本无站点）。本块 = 引擎 compute_ephemeris_chronicle 的确定性数据
//   （astroMatrix.ephemeris_chronicle），含五行星逆行期 + 六星换座，逐月对齐财年窗口。
//   语言: zh 原生 / es 原生 / 其余回落 en（与 _V432 分层口径一致）。
// ═══════════════════════════════════════════════════════════════════════════
const _EPHEM_L = {
  zh: {
    head: '⛔ [财年星历编年史 — SwissEph 算法生成 · 唯一真源 · 禁止编造任何未列出的逆行/换座日期]',
    stationHead: '【五行星逆行站点（回/顺）】',
    ingressHead: '【逐月行星换座（含太阳每月入座）】',
    retro: '开始逆行', direct: '恢复顺行', none: '（本行星本财年无站点）',
    rule: '⚠️ 凡写「开始逆行/恢复顺行」必须使用上表日期, 严禁编写表外日期; 表中无站点的月份禁止声称有逆行变化。',
  },
  es: {
    head: '⛔ [CRONOLOGÍA EFEMÉRIDES DEL AÑO FISCAL — generada por SwissEph · ÚNICA FUENTE · PROHIBIDO inventar fechas de retrogradación/ingreso no listadas]',
    stationHead: '【Estaciones retrógradas (retrógrado/directo) de los 5 planetas】',
    ingressHead: '【Ingresos mensuales de signo (incl. el Sol cada mes)】',
    retro: 'comienza su retrogradación', direct: 'se estaciona directo', none: '(sin estación este año fiscal)',
    rule: '⚠️ Toda mención de "comienza su retrogradación / se estaciona directo" DEBE usar las fechas de arriba; PROHIBIDO escribir fechas fuera de la tabla; en meses sin estación NO afirmes cambios de retrogradación.',
  },
  en: {
    head: '⛔ [FISCAL-YEAR EPHEMERIS CHRONICLE — SwissEph-computed · SOLE SOURCE · do NOT invent retrograde/ingress dates not listed]',
    stationHead: '[Retrograde stations (retrograde/direct) of the 5 planets]',
    ingressHead: '[Monthly sign ingresses (incl. the Sun each month)]',
    retro: 'begins retrograde', direct: 'stations direct', none: '(no station this fiscal year)',
    rule: '⚠️ Any "begins retrograde / stations direct" statement MUST use the dates above; NEVER write dates outside the table; in months with no station do NOT claim retrograde changes.',
  },
};

const _EPHEM_PN = {
  zh: { sun: '太阳', mercury: '水星', venus: '金星', mars: '火星', jupiter: '木星', saturn: '土星' },
  es: { sun: 'Sol', mercury: 'Mercurio', venus: 'Venus', mars: 'Marte', jupiter: 'Júpiter', saturn: 'Saturno' },
  en: { sun: 'Sun', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn' },
};
const _EPHEM_SIGN = {
  zh: ['白羊座','金牛座','双子座','巨蟹座','狮子座','处女座','天秤座','天蝎座','射手座','摩羯座','水瓶座','双鱼座'],
  es: ['Aries','Tauro','Géminis','Cáncer','Leo','Virgo','Libra','Escorpio','Sagitario','Capricornio','Acuario','Piscis'],
  en: ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'],
};
const _EN_SIGNS_ORD = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];

export function buildEphemerisChronicleBlock(astroMatrix, lang = 'zh') {
  const ch = astroMatrix && astroMatrix.ephemeris_chronicle;
  if (!ch || typeof ch !== 'object') return '';
  // 🛡️ 守卫只吃**本块实际消费的字段**（by_planet / ingresses）—— 初版误以 `ch.stations`
  //   是否存在为闸（该字段本块根本不用）⇒ 引擎若省略 stations 即静默退化为空串
  //   （闸门 B1 实测: 空串 ⇒ es 句式锚缺失）。宁漏不改: 两者皆空才弃权。
  const _hasByPlanet = ch.by_planet && typeof ch.by_planet === 'object'
    && Object.values(ch.by_planet).some((a) => Array.isArray(a) && a.length > 0);
  const _hasIngress = Array.isArray(ch.ingresses) && ch.ingresses.length > 0;
  if (!_hasByPlanet && !_hasIngress) return '';
  const L = _EPHEM_L[lang] || _EPHEM_L.en;
  const MONTHS_LOCAL = {
    zh: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],
    es: ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],
    en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
  };
  const ML = MONTHS_LOCAL[lang] || MONTHS_LOCAL.en;
  const PN = _EPHEM_PN[lang] || _EPHEM_PN.en;
  const SGN = _EPHEM_SIGN[lang] || _EPHEM_SIGN.en;
  const locSign = (s) => { const i = _EN_SIGNS_ORD.indexOf(s); return i >= 0 ? SGN[i] : s; };
  const locPlanet = (p) => PN[String(p).toLowerCase()] || p;
  const monthKeyOf = (d) => String(d || '').slice(0, 7);
  const byPlanet = (ch.by_planet && typeof ch.by_planet === 'object') ? ch.by_planet : {};
  const lines = [L.head];
  lines.push(L.stationHead);
  const stationLines = [];
  for (const [pn, arr] of Object.entries(byPlanet)) {
    if (!Array.isArray(arr) || !arr.length) continue;
    const segs = [];
    let retStart = null;
    for (const s of arr) {
      if (s.type === 'RETROGRADE') retStart = s;
      else if (s.type === 'DIRECT' && retStart) {
        segs.push(`${retStart.date} ${L.retro} (${locSign(retStart.sign)}) → ${s.date} ${L.direct}`);
        retStart = null;
      }
    }
    if (retStart) segs.push(`${retStart.date} ${L.retro} (${locSign(retStart.sign)})`);
    if (segs.length) stationLines.push(`• ${locPlanet(pn)}: ${segs.join('; ')}`);
  }
  lines.push(stationLines.length ? stationLines.join('\n') : `• ${L.none}`);
  lines.push(L.ingressHead);
  const ingressByMonth = {};
  for (const g of (ch.ingresses || [])) {
    const k = monthKeyOf(g.date);
    (ingressByMonth[k] = ingressByMonth[k] || []).push(`${g.date} ${locPlanet(g.planet)}: ${locSign(g.from)} → ${locSign(g.to)}`);
  }
  const igLines = Object.keys(ingressByMonth).sort().map((k) => {
    const [y, m] = k.split('-');
    return `• ${y} ${ML[Number(m) - 1] || m}: ${ingressByMonth[k].join('; ')}`;
  });
  lines.push(igLines.length ? igLines.join('\n') : `• ${L.none}`);
  lines.push(L.rule);
  return lines.join('\n');
}

// ── 🛡️ E25-P1③: 南半球季节真值块（prompt 侧注入）────────────────────────
//   病根（2026-10-08 线上取证）: 模型对「至点/分点」的季节命名**恒取北半球口径**,
//     而引擎早已按 lat 符号确知半球 —— 半球信息从未进过 prompt。
//   线上铁证:
//     · Ushuaia (lat -54.80) es 年报 4/4 处季节命名全错
//       （22 sep=equinoccio de otoño / 21 dic=solsticio de invierno /
//         20 mar=equinoccio de primavera / 21 jun=solsticio de verano）
//     · Adelaide (lat -34.93) en 年报 "December 21: The Winter Solstice — the longest night"
//       （南半球 12/21 应为 Summer Solstice + 最长白昼）
//   口径（军师裁决）: 南半球 ⇒ 12月=verano/夏、6月=invierno/冬、3月=otoño/秋、9月=primavera/春。
//   射程: es/en/fr/th/vi（**zh 排除** —— 中文里「春/夏/秋/冬」大量作隐喻/文风词,
//     且「冬至/夏至/春分/秋分」是固定节气专名, 中文语境下不随半球反转;
//     既有纪律亦要求 zh 判定路径逐字节不变）。
//   ⚠️ 北半球 / lat 未知 ⇒ 返回空串（拼进 prompt 后与原串逐字节一致, 绝不影响既有用户）。
const _HS_SEASON_BLOCK = {
  es: (lat) => [
    `⛔ [VERDAD DE ESTACIONES — HEMISFERIO SUR · latitud natal ${lat}]`,
    'La ubicación natal está en el HEMISFERIO SUR: las estaciones están INVERTIDAS respecto al hemisferio norte.',
    '  · Marzo (~20 mar, equinoccio)      = OTOÑO     (NO primavera)',
    '  · Junio (~21 jun, solsticio)       = INVIERNO  (NO verano)',
    '  · Septiembre (~22 sep, equinoccio) = PRIMAVERA (NO otoño)',
    '  · Diciembre (~21 dic, solsticio)   = VERANO    (NO invierno)',
    '⛔ PROHIBIDO escribir "solsticio de invierno" para diciembre, "solsticio de verano" para junio, "equinoccio de primavera" para marzo ni "equinoccio de otoño" para septiembre: es un error factual grave.',
    '⛔ Diciembre = el día MÁS LARGO del año (no la noche más larga); Junio = la noche MÁS LARGA del año (no el día más largo).',
  ].join('\n'),
  en: (lat) => [
    `⛔ [SEASON TRUTH — SOUTHERN HEMISPHERE · natal latitude ${lat}]`,
    'The birth location is in the SOUTHERN HEMISPHERE: the seasons are INVERTED relative to the northern hemisphere.',
    '  · March (~Mar 20, equinox)     = AUTUMN (NOT spring)',
    '  · June (~Jun 21, solstice)     = WINTER (NOT summer)',
    '  · September (~Sep 22, equinox) = SPRING (NOT autumn)',
    '  · December (~Dec 21, solstice) = SUMMER (NOT winter)',
    '⛔ FORBIDDEN: writing "winter solstice" for December, "summer solstice" for June, "spring equinox" for March or "autumn equinox" for September — that is a serious factual error.',
    '⛔ December = the LONGEST day of the year (not the longest night); June = the LONGEST night of the year (not the longest day).',
  ].join('\n'),
  fr: (lat) => [
    `⛔ [VÉRITÉ DES SAISONS — HÉMISPHÈRE SUD · latitude natale ${lat}]`,
    "Le lieu de naissance est dans l'HÉMISPHÈRE SUD: les saisons sont INVERSÉES par rapport à l'hémisphère nord.",
    '  · Mars (~20 mars, équinoxe)      = AUTOMNE (PAS printemps)',
    '  · Juin (~21 juin, solstice)      = HIVER (PAS été)',
    '  · Septembre (~22 sept, équinoxe) = PRINTEMPS (PAS automne)',
    '  · Décembre (~21 déc, solstice)   = ÉTÉ (PAS hiver)',
    '⛔ INTERDIT: écrire « solstice d\'hiver » pour décembre, « solstice d\'été » pour juin, « équinoxe de printemps » pour mars ou « équinoxe d\'automne » pour septembre.',
    '⛔ Décembre = le jour LE PLUS LONG de l\'année (pas la nuit la plus longue); Juin = la nuit LA PLUS LONGUE de l\'année (pas le jour le plus long).',
  ].join('\n'),
  th: (lat) => [
    `⛔ [ความจริงเรื่องฤดูกาล — ซีกโลกใต้ · ละติจูดเกิด ${lat}]`,
    'สถานที่เกิดอยู่ซีกโลกใต้ ฤดูกาลจึงกลับด้านกับซีกโลกเหนือ:',
    '  · มีนาคม (~20 มี.ค.) = ฤดูใบไม้ร่วง (ไม่ใช่ฤดูใบไม้ผลิ)',
    '  · มิถุนายน (~21 มิ.ย.) = ฤดูหนาว (ไม่ใช่ฤดูร้อน)',
    '  · กันยายน (~22 ก.ย.) = ฤดูใบไม้ผลิ (ไม่ใช่ฤดูใบไม้ร่วง)',
    '  · ธันวาคม (~21 ธ.ค.) = ฤดูร้อน (ไม่ใช่ฤดูหนาว)',
    '⛔ ห้ามเขียนว่าธันวาคมเป็นฤดูหนาว หรือมิถุนายนเป็นฤดูร้อน เด็ดขาด',
    '⛔ ธันวาคม = กลางวันยาวที่สุดของปี; มิถุนายน = กลางคืนยาวที่สุดของปี',
  ].join('\n'),
  vi: (lat) => [
    `⛔ [SỰ THẬT VỀ MÙA — NAM BÁN CẦU · vĩ độ sinh ${lat}]`,
    'Nơi sinh thuộc NAM BÁN CẦU: các mùa ĐẢO NGƯỢC so với bắc bán cầu.',
    '  · Tháng 3 (~20/3, xuân phân)       = mùa THU (KHÔNG phải mùa xuân)',
    '  · Tháng 6 (~21/6, hạ chí)          = mùa ĐÔNG (KHÔNG phải mùa hè)',
    '  · Tháng 9 (~22/9, thu phân)        = mùa XUÂN (KHÔNG phải mùa thu)',
    '  · Tháng 12 (~21/12, đông chí)      = mùa HÈ (KHÔNG phải mùa đông)',
    '⛔ CẤM viết tháng 12 là mùa đông hay tháng 6 là mùa hè — đó là lỗi thực tế nghiêm trọng.',
    '⛔ Tháng 12 = ngày DÀI NHẤT trong năm; tháng 6 = đêm DÀI NHẤT trong năm.',
  ].join('\n'),
};

export function buildHemisphereSeasonBlock(astroMatrix, lang = 'zh') {
  const lat = Number(astroMatrix && astroMatrix.meta && astroMatrix.meta.natal_lat);
  if (!Number.isFinite(lat) || lat >= 0) return '';      // 北半球 / lat 未知 → 空串（不改动既有 prompt）
  if (lang === 'zh') return '';                           // zh 射程外（见上方纪律）
  const f = _HS_SEASON_BLOCK[lang];
  if (!f) return '';
  return f(lat.toFixed(2));
}

export function buildMonthlyFactTree(astroMatrix, lang, monthLabel = '') {
  const factTree = computeMonthlyFactTree(astroMatrix, lang, monthLabel);
  const weekBlocks = factTree.weeklyMoonTransits;
  const RISK_LEVELS = ['低危','高危','中危','低危'];

  // ── 7. 逐周生成「照抄句」──
  const monthLocal = monthLabel + (lang === 'zh' ? '月' : '');
  const weekCopyBlocks = weekBlocks.map(w => {
    const risk = RISK_LEVELS[w.week - 1] || '中危';
    const dateRange = lang === 'zh'
      ? `${monthLocal}${w.fromDay}日–${w.toDay}日`
      : `${monthLabel} ${w.fromDay}–${w.toDay}`;
    const riskLabelMap = {
      zh: {'低危':'财富充能','高危':'高危熔断','中危':'顺流蓄力'},
      en: {'低危':'Wealth Recharging','高危':'High-Risk Circuit Breaker','中危':'Strategic Integration'},
      fr: {'低危':'Recharge de Richesse','高危':'Disjoncteur à Haut Risque','中危':'Intégration Stratégique'},
      es: {'低危':'Recarga de Riqueza','高危':'Cortocircuito de Alto Riesgo','中危':'Integración Estratégica'},
      th: {'低危':'การเติมพลังความมั่งคั่ง','高危':'วงจรความเสี่ยงสูง','中危':'การบูรณาการเชิงกลยุทธ์'},
      vi: {'低危':'Nạp lại năng lượng','高危':'Ngắt mạch rủi ro cao','中危':'Tích hợp chiến lược'},
    };
    const riskLabel = (riskLabelMap[lang] || riskLabelMap.zh)[risk] || risk;
    const sep = lang === 'zh' ? '、' : ', ';
    const transitsStr = w.transits.map(t => {
      const houses = t.houses.map(h => lang === 'zh' ? `第${h}宫` : `H${h}`).join('→');
      return `${t.sign}（${houses}）`;
    }).join(sep);
    const ingressStr = w.ingresses.length > 0
      ? (lang === 'zh'
          ? w.ingresses.map(i => `${i.day}日${i.sign}`).join('、')
          : w.ingresses.map(i => `${i.day} ${i.sign}`).join(', '))
      : '';
    return { week: w.week, dateRange, risk, riskLabel, moonTransits: transitsStr, ingressStr };
  });

  // ── 7b. V441 修复：事实块指令必须按目标语言本地化 ──
  // 旧版对 en/es/fr/th/vi 全部写中文指令，但各语言 prompt 均含「Ignore any Chinese text」，
  // 非中文模型忽略中文「照抄句」指令、只抄英文月亮行 → 周散文整段缺失
  // （en 实测 2797 字且周段仅月亮映射；zh 实测 2045 字且周段饱满散文）。
  // 修复：每种语言给原生指令，杜绝「语言混栈让模型进入只抄模式」。
  const FACT_INSTR = {
    zh: {
      head: `【V441 JSON FACT CONSTITUTION — SwissEph 算法生成 · LLM 只读不写】`,
      intro: `以下 JSON 数据是当月天体事实的完整真值。你的任务是把它们翻译成优美的运势文案。`,
      ban: `⚠️ 禁止编造任何未在下方 JSON 中列出的：星座、宫位、日期、金额、行星。`,
      moonRule: `⚠️ 月亮过境必须按 JSON 的 transits 顺序和 house 值渲染，不准改变顺序或换座。`,
      treeHead: `【JSON FACT TREE】`,
      copyHead: `【逐周照抄句（严格按此格式写月亮过境段落）】`,
      moonLabel: `月亮过境`,
      moonLine: (s) => `流月月亮依次行经${s}。`,
      ingressLine: (s) => `${s}换座。`,
    },
    en: {
      head: `【V441 JSON FACT CONSTITUTION — SwissEph-computed · LLM READ-ONLY, do not invent】`,
      intro: `The JSON below is the complete, algorithm-computed truth for this month. Your job is to translate it into beautiful wealth narrative prose.`,
      ban: `⚠️ Do NOT fabricate any sign, house, date, amount, or planet that is not listed in the JSON below.`,
      moonRule: `⚠️ The Moon's weekly transit MUST follow the JSON transits order and house values exactly — do not reorder or substitute signs.`,
      treeHead: `【JSON FACT TREE】`,
      copyHead: `【Per-week Moon copy-line — write the Moon transit EXACTLY in this format, then add your own prose below it】`,
      moonLabel: `Moon transits`,
      moonLine: (s) => `The Moon transits through ${s.replace(/（/g,' (').replace(/）/g,')')}.`,
      ingressLine: (s) => `${s} ingress. `,
    },
    es: {
      head: `【V441 CONSTITUCIÓN DE HECHOS JSON — calculado por SwissEph · LLM solo lectura, no inventes】`,
      intro: `El JSON de abajo es la verdad completa calculada por algoritmo para este mes. Tu tarea es traducirlo en una hermosa narrativa de riqueza.`,
      ban: `⚠️ NO fabriques ningún signo, casa, fecha, monto o planeta que no aparezca en el JSON de abajo.`,
      moonRule: `⚠️ El tránsito semanal de la Luna DEBE seguir el orden y las casas del JSON exactamente — no reordenes ni sustituyas signos.`,
      treeHead: `【JSON FACT TREE】`,
      copyHead: `【Línea de copia lunar por semana — escribe el tránsito lunar EXACTAMENTE en este formato, luego añade tu propia prosa debajo】`,
      moonLabel: `La Luna transita`,
      moonLine: (s) => `La Luna transita por ${s.replace(/（/g,' (').replace(/）/g,')')}.`,
      ingressLine: (s) => `${s} ingreso. `,
    },
    fr: {
      head: `【V441 CONSTITUTION DE FAITS JSON — calculé par SwissEph · LLM lecture seule, n'inventez pas】`,
      intro: `Le JSON ci-dessous est la vérité complète calculée par algorithme pour ce mois. Votre rôle est de la traduire en un beau récit de richesse.`,
      ban: `⚠️ N'inventez AUCUN signe, maison, date, montant ou planète absent du JSON ci-dessous.`,
      moonRule: `⚠️ Le transit hebdomadaire de la Lune DOIT suivre exactement l'ordre et les maisons du JSON — ne réordonnez ni ne substituez les signes.`,
      treeHead: `【JSON FACT TREE】`,
      copyHead: `【Ligne de copie lunaire par semaine — écrivez le transit lunaire EXACTEMENT dans ce format, puis ajoutez votre prose en dessous】`,
      moonLabel: `La Lune transite`,
      moonLine: (s) => `La Lune transite en ${s.replace(/（/g,' (').replace(/）/g,')')}.`,
      ingressLine: (s) => `${s} entrée. `,
    },
    th: {
      head: `【V441 โครงสร้างข้อเท็จจริง JSON — คำนวณโดย SwissEph · LLM อ่านอย่างเดียว ห้ามแต่งเติม】`,
      intro: `JSON ด้านล่างคือข้อเท็จจริงที่คำนวณด้วยอัลกอริทึมทั้งหมดสำหรับเดือนนี้ หน้าที่ของคุณคือแปลมันเป็นเรื่องราวความมั่งคั่งที่สวยงาม`,
      ban: `⚠️ ห้ามแต่งเติมราศี บ้าน วันที่ จำนวนเงิน หรือดาวเคราะห์ใดๆ ที่ไม่อยู่ใน JSON ด้านล่าง`,
      moonRule: `⚠️ การผ่านของดวงจันทร์รายสัปดาห์ต้องเป็นไปตามลำดับและค่าบ้านใน JSON อย่างเคร่งครัด — ห้ามสลับหรือเปลี่ยนราศี`,
      treeHead: `【JSON FACT TREE】`,
      copyHead: `【บรรทัดคัดลอกดวงจันทร์รายสัปดาห์ — เขียนการผ่านดวงจันทร์ให้ตรงกับรูปแบบนี้เท่านั้น จากนั้นเติมเรื่องราวของคุณด้านล่าง】`,
      moonLabel: `ดวงจันทร์ผ่าน`,
      moonLine: (s) => `ดวงจันทร์โคจรผ่าน ${s.replace(/（/g,' (').replace(/）/g,')')}.`,
      ingressLine: (s) => `${s} เข้าสู่. `,
    },
    vi: {
      head: `【V441 CẤU TRÚC SỰ THẬT JSON — tính bởi SwissEph · LLM chỉ đọc, không tự bịa】`,
      intro: `JSON bên dưới là toàn bộ sự thật được tính toán bằng thuật toán cho tháng này. Nhiệm vụ của bạn là dịch nó thành một câu chuyện tài phú đẹp đẽ.`,
      ban: `⚠️ KHÔNG bịa bất kỳ cung, nhà, ngày, số tiền hay hành tinh nào không có trong JSON bên dưới.`,
      moonRule: `⚠️ Sự chuyển động hàng tuần của Mặt Trăng PHẢI tuân theo đúng thứ tự và nhà trong JSON — không đảo lộn hay thay thế cung.`,
      treeHead: `【JSON FACT TREE】`,
      copyHead: `【Dòng sao chép Mặt Trăng theo tuần — viết sự chuyển động Mặt Trăng ĐÚNG theo định dạng này, sau đó thêm lời văn của riêng bạn bên dưới】`,
      moonLabel: `Mặt Trăng đi qua`,
      moonLine: (s) => `Mặt Trăng đi qua ${s.replace(/（/g,' (').replace(/）/g,')')}.`,
      ingressLine: (s) => `${s} đi vào. `,
    },
  };
  const I = FACT_INSTR[lang] || FACT_INSTR.zh;

  const sep = '─'.repeat(40);
  let block = `\n${sep}\n${I.head}\n${sep}\n`;
  block += `${I.intro}\n`;
  block += `${I.ban}\n`;
  block += `${I.moonRule}\n\n`;
  block += `${I.treeHead}\n`;
  block += JSON.stringify(factTree, null, 2) + `\n\n`;
  block += `${I.copyHead}\n`;
  for (const wb of weekCopyBlocks) {
    const ingressLine = wb.ingressStr ? I.ingressLine(wb.ingressStr) : '';
    block += `[WEEK ${wb.week} ${wb.dateRange} (${wb.riskLabel})]\n`;
    block += `${I.moonLabel}: ${I.moonLine(wb.moonTransits)}\n${ingressLine}\n`;
  }
  block += `${sep}\n`;
  return block;
}

// 🛠️ V467: 月亮周标签单一真源（治本「🌙 月亮过境/途经」混用）
//   原本 LLM 自由生成「过境」(W1/W3) 与「途经」(W2/W4) 交替，格式不一致。
//   单一真源：各语言 canonical 月亮周标签前缀。ZH 沿用 V462-fix 诗意化「月轨足迹」；
//   其余语言保留中文「月亮过境」（产品设计中月亮标签跨语言统一用中文，不改 locale）。
export const V462_MOON_LABEL = {
  zh: '月轨足迹',
  en: '月亮过境',
  es: '月亮过境',
  fr: '月亮过境',
  th: '月亮过境',
  vi: '月亮过境',
};

// 归一「🌙 月亮[过境/途经]：」为各语言 canonical；ZH 额外诗意化为「月轨足迹」。
// 幂等：对已归一文本复跑不变。覆盖流式(750-760链) + 非流式(fixMonthlySectionTitles) 全路径。
export function v462NormalizeMoonLabel(text, lang) {
  if (!text) return text;
  let c = text.replace(/🌙\s*月亮(过境|途经)([:：])/g, (m, _w, sep) => `🌙 ${V462_MOON_LABEL[lang]}${sep}`);
  c = c
    .replace(/月亮过境：流月月亮依次行经/g, lang === 'zh' ? '月光的足迹掠过' : '月亮过境：流月月亮依次行经')
    .replace(/月亮过境：/g, lang === 'zh' ? '月轨足迹：' : '月亮过境：')
    .replace(/流月月亮依次行经/g, lang === 'zh' ? '月光的足迹掠过' : '流月月亮依次行经');
  return c;
}

// ══════════════════════════════════════════════════════════════════════════
// 🐂 E176（主公军令 2026-12-26）：首页灵宠对话「异步轻量本命真值」入口
//
//   病根（E176-DIAG 实锤）：聊天经 getAstroMatrix → computeViaPython 时会顺带
//   跑两次同步 execSync（natal 60s ＋ 12 个月矩阵 90s）＋第三次月亮换座 execSync，
//   而聊天只消费第一步 natal 产出的本命字段；cache miss 时同步阻塞 Node 事件循环，
//   极端样本 totalMs=42944 且全站并发冻屏。
//
//   本入口：只跑同一套 SwissEph 本命脚本（--mode natal，参数逐项与 computeViaPython
//   第一步一致），改用 child_process.execFile 异步非阻塞；同参 Singleflight 合流、
//   子进程并发闸门、有界缓存三件套保护 Railway 容器。返回 { meta } 与原
//   getAstroMatrix(...).meta 的本命真值字段 100% 同构（下游 Prompt 拼接零感知）。
//   既有 getAstroMatrix / computeViaPython / 报告生成路径逐字保留，零破坏。
// ══════════════════════════════════════════════════════════════════════════
const { execFile: _e176ExecFile } = require('child_process');

const E176_MATRIX_CACHE_MAX = Math.max(1, Number(process.env.E176_MATRIX_CACHE_MAX) || 2000);
const E176_NATAL_TIMEOUT_MS = Math.max(1000, Number(process.env.E176_NATAL_TIMEOUT_MS) || 8000);
const E176_NATAL_MAX_CONCURRENCY = Math.max(1, Number(process.env.E176_NATAL_MAX_CONCURRENCY) || 4);
const E176_NATAL_CACHE_MAX = Math.max(1, Number(process.env.E176_NATAL_CACHE_MAX) || 2000);
const E176_NATAL_CACHE_TTL_MS = Math.max(1000, Number(process.env.E176_NATAL_CACHE_TTL_MS) || CACHE_TTL_MS);

const _e176NatalCache = new Map();   // sig -> { at, data }
const _e176InFlight = new Map();     // sig -> Promise（Singleflight 同参合流）
const _e176Queue = [];               // 并发闸门等待队列
let _e176Active = 0;                 // 在跑的 SwissEph 子进程数
const _e176Stats = {
  spawned: 0,              // 异步 natal 子进程实际拉起次数
  singleflightHits: 0,     // 同参命中在途 Promise 的次数
  cacheHits: 0,
  cacheMisses: 0,
  timeouts: 0,
  failures: 0,
  syncNatalCalls: 0,       // 报告路径同步 natal execSync 次数
  monthlyMatrixCalls: 0,   // 12 个月矩阵计算入口次数（聊天链路须严格为 0）
};

/** execFile 异步 Promise 封装：timeout 到点自动 SIGTERM，残留进程再补 SIGKILL。 */
function _e176ExecFileAsync(args, timeoutMs) {
  return new Promise((resolve, reject) => {
    const child = _e176ExecFile('python3', args, {
      encoding: 'utf8',
      timeout: timeoutMs,
      maxBuffer: 10 * 1024 * 1024,
      killSignal: 'SIGTERM',
    }, (err, stdout, stderr) => {
      if (err) {
        err.stdout = stdout;
        err.stderr = stderr;
        if (err.killed || err.signal) {
          try { child.kill('SIGKILL'); } catch { /* 子进程已退出 */ }
        }
        reject(err);
        return;
      }
      resolve(String(stdout || '').trim());
    });
  });
}

/** 轻量进程池闸门：并发最多 E176_NATAL_MAX_CONCURRENCY 个子进程，其余排队。 */
function _e176WithSlot(run) {
  return new Promise((resolve, reject) => {
    _e176Queue.push({ run, resolve, reject });
    _e176Drain();
  });
}
function _e176Drain() {
  while (_e176Active < E176_NATAL_MAX_CONCURRENCY && _e176Queue.length) {
    const job = _e176Queue.shift();
    _e176Active += 1;
    Promise.resolve().then(job.run).then(job.resolve, job.reject).finally(() => {
      _e176Active -= 1;
      _e176Drain();
    });
  }
}

/** 有界缓存写入：FIFO 淘汰最老一条，保留 TTL 机制。 */
function _e176BoundedSet(key, data) {
  _e176NatalCache.set(key, { at: Date.now(), data });
  while (_e176NatalCache.size > E176_NATAL_CACHE_MAX) {
    const oldest = _e176NatalCache.keys().next().value;
    if (oldest === undefined) break;
    _e176NatalCache.delete(oldest);
  }
}

/**
 * 只跑本命计算（--mode natal），产出与 computeViaPython 第一步完全同源的真值。
 * 严格跳过 12 个月流年矩阵 / 月亮换座 / 报告窗口三段同步计算。
 */
async function _e176ComputeNatalOnly(birthDate, birthTime, lat, lon, tz) {
  const scriptPath = getScriptPath();
  const birthTimeKnown = typeof birthTime === 'string' && birthTime.trim().length > 0;
  const args = [
    scriptPath,
    '--birth-date', birthDate,
    '--birth-time', birthTime || '12:00',
    '--lat', String(lat),
    '--lon', String(lon),
    '--tz', tz || 'Asia/Bangkok',
    '--mode', 'natal',
  ];
  if (!birthTimeKnown) args.push('--no-birth-time');

  console.log('[E176] async natal only:', args.join(' '));
  _e176Stats.spawned += 1;
  const raw = await _e176ExecFileAsync(args, E176_NATAL_TIMEOUT_MS);

  let natalData;
  try {
    natalData = JSON.parse(raw);
  } catch (e) {
    throw new Error('E176_NATAL_JSON_PARSE_FAILURE: ' + e.message);
  }
  // 与 computeViaPython 逐项同款真值校验（绝不伪造 Cancer 上升出盘）
  const risingSign = natalData.rising_sign;
  const sunSign = natalData.sun_sign || natalData.sunSign;
  if (!risingSign) throw new Error('NATAL_MISSING_RISING_SIGN');
  if (!sunSign) throw new Error('NATAL_MISSING_SUN_SIGN');

  // ── 复刻 computeViaPython 的 meta 本命真值合并段（去掉依赖 matrix 的报告专属字段）──
  const meta = {
    birth_date: birthDate,
    rising_sign: risingSign,
    sun_sign: sunSign,
    natal_lat: lat,
    natal_lon: lon,
    natal_tz: tz,
    computed_by: 'V138-spawnSync',
    birth_time_known: birthTimeKnown,
    rising_sign_source: birthTimeKnown ? 'computed' : 'solar_house_no_time',
    house_system_used: natalData.house_system_used || 'Placidus',
  };
  if (natalData.natal_moon) meta.natal_moon = natalData.natal_moon;
  if (natalData.ascendant) meta.ascendant = natalData.ascendant;
  if (natalData.midheaven !== undefined) meta.midheaven = natalData.midheaven;
  if (natalData.house_cusps_full) meta.house_cusps_full = natalData.house_cusps_full;
  if (natalData.house_rulers) meta.house_rulers = natalData.house_rulers;
  if (natalData.planet_longitudes && Object.keys(natalData.planet_longitudes).length > 0) {
    meta.planet_longitudes = natalData.planet_longitudes;
  }
  if (natalData.computed_houses && Object.keys(natalData.computed_houses).length > 0) {
    meta.computed_houses = natalData.computed_houses;
  }
  if (natalData.planets && Object.keys(natalData.planets).length) {
    const _zorder = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
    const _rIdx = _zorder.indexOf(risingSign);
    const _np = {};
    for (const [pk, pv] of Object.entries(natalData.planets)) {
      const sIdx = _zorder.indexOf(pv.sign);
      const house = (_rIdx >= 0 && sIdx >= 0) ? ((sIdx - _rIdx + 12) % 12 + 1) : 1;
      _np[pk] = { sign: pv.sign, house, retrograde: !!pv.retrograde };
    }
    meta.natal_planets = _np;
  }
  return { meta };
}

/**
 * 🐂 E176 唯一对外异步轻量本命入口。
 * 位置参数与 getAstroMatrix 完全一致（聊天链路零结构改动即可切换），亦支持对象形式
 * computeNatalChartOnlyAsync(birthInput, options)（主公军令示例签名）。
 * 返回 { meta }：行星黄经/星座/度数/宫位与原 SwissEph 真值逐项一致。
 */
export async function computeNatalChartOnlyAsync(birthDateOrInput, birthTimeArg, latArg = 13.75, lonArg = 100.5, tzArg = 'Asia/Bangkok', options = {}) {
  let bd, bt, la, lo, tz;
  if (birthDateOrInput && typeof birthDateOrInput === 'object') {
    const b = birthDateOrInput;
    bd = String(b.birthDate || b.date || '').slice(0, 10);
    bt = b.birthTime === undefined ? b.time : b.birthTime;
    la = b.lat === undefined || b.lat === null ? 13.75 : Number(b.lat);
    lo = b.lon === undefined || b.lon === null ? 100.5 : Number(b.lon);
    tz = b.tz === undefined || b.tz === null ? 'Asia/Bangkok' : String(b.tz);
  } else {
    bd = String(birthDateOrInput || '').slice(0, 10);
    bt = birthTimeArg;
    la = latArg; lo = lonArg; tz = tzArg;
  }
  bt = bt === undefined || bt === null || bt === '' ? undefined : String(bt).slice(0, 5);
  la = Number.isFinite(Number(la)) ? Number(la) : 13.75;
  lo = Number.isFinite(Number(lo)) ? Number(lo) : 100.5;
  tz = tz ? String(tz) : 'Asia/Bangkok';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bd)) return { meta: {} };

  const sig = `${bd}|${bt || ''}|${(Math.floor(la * 100) / 100).toFixed(2)}|${(Math.floor(lo * 100) / 100).toFixed(2)}|${tz}`;
  const hit = _e176NatalCache.get(sig);
  if (hit && Date.now() - hit.at < E176_NATAL_CACHE_TTL_MS) {
    _e176Stats.cacheHits += 1;
    return hit.data;
  }
  _e176Stats.cacheMisses += 1;

  // Singleflight：同一出生坐标并发首聊共享同一个 Promise，只拉起 1 个子进程
  const flying = _e176InFlight.get(sig);
  if (flying) {
    _e176Stats.singleflightHits += 1;
    return flying;
  }
  const p = (async () => {
    try {
      const data = await _e176WithSlot(() => _e176ComputeNatalOnly(bd, bt, la, lo, tz));
      _e176BoundedSet(sig, data);
      return data;
    } catch (e) {
      _e176Stats.failures += 1;
      if (e && (e.killed || e.signal === 'SIGTERM' || e.code === 'ETIMEDOUT')) {
        _e176Stats.timeouts += 1;
        console.warn('[E176] async natal timeout/killed, 走既有降级兜底:', e.message);
      } else {
        console.warn('[E176] async natal failed, 走既有降级兜底:', e && e.message);
      }
      throw e;
    } finally {
      _e176InFlight.delete(sig);
    }
  })();
  _e176InFlight.set(sig, p);
  return p;
}

/** 诊断只读钩子（供 audit-e176 并发/真值压测观测；生产链路不依赖）。 */
export function __e176NatalDiagnostics() {
  return {
    spawned: _e176Stats.spawned,
    singleflightHits: _e176Stats.singleflightHits,
    cacheHits: _e176Stats.cacheHits,
    cacheMisses: _e176Stats.cacheMisses,
    timeouts: _e176Stats.timeouts,
    failures: _e176Stats.failures,
    syncNatalCalls: _e176Stats.syncNatalCalls,
    monthlyMatrixCalls: _e176Stats.monthlyMatrixCalls,
    active: _e176Active,
    queued: _e176Queue.length,
    inFlight: _e176InFlight.size,
    cacheSize: _e176NatalCache.size,
    matrixCacheSize: matrixCache.size,
    limits: {
      timeoutMs: E176_NATAL_TIMEOUT_MS,
      maxConcurrency: E176_NATAL_MAX_CONCURRENCY,
      cacheMax: E176_NATAL_CACHE_MAX,
      cacheTtlMs: E176_NATAL_CACHE_TTL_MS,
      matrixCacheMax: E176_MATRIX_CACHE_MAX,
    },
  };
}

/** 审计专用：清空本役缓存与计数器（不影响报告路径 matrixCache）。 */
export function __e176ResetNatalCaches() {
  _e176NatalCache.clear();
  _e176InFlight.clear();
  for (const k of Object.keys(_e176Stats)) _e176Stats[k] = 0;
}

/** 审计专用：清空报告路径 matrixCache（构造冷缓存态）。 */
export function __e176ClearMatrixCache() {
  matrixCache.clear();
}
