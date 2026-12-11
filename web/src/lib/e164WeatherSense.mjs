/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🌦 E164 WEATHER-SENSE（主公军令 2026-12-07）：零成本 IP 地理 × 实时气象 × 常驻地记忆纯逻辑核
 * ═══════════════════════════════════════════════════════════════════════════
 *   · 客户端 IP 公网判定 ＋ ipwho.is 解析（1500ms 硬超时 · IP 级 24h LRU）
 *   · Open-Meteo 免 Key 气象（经纬度两位小数网格 · 30min 缓存 · 2000ms 硬超时）
 *     ＋ 城市名地理编码（Open-Meteo Geocoding · 24h 缓存）
 *   · 常驻地优先级：用户亲口告知 ＞ 已存城市 ＞ IP 自动推断
 *   · 网络一律经注入 fetchImpl（纯核自身零网络）；任何失败 ⇒ null 静默降级，绝不阻塞回复。
 *   · 提示词块（六语）见 e164PromptBlocks.mjs。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { e164Locale } from './e164CompanionIntellect.mjs';

/* ═══════════════ IP 公网判定 ═══════════════ */

/** 公网 IP 判定（回环/内网/链路本地/CGNAT/未知 ⇒ false ⇒ 静默降级） */
export function e164IsPublicIp(ip) {
  const s = String(ip == null ? '' : ip).trim().toLowerCase();
  let a = s;
  if (a.startsWith('::ffff:')) a = a.slice(7);
  if (!a || a === '::1' || a === '::' || a === 'unknown') return false;
  if (a.includes(':')) {
    if (/^f[cd][0-9a-f]{2}:/.test(a) || /^fe[89ab][0-9a-f]:/.test(a)) return false;
    return true;
  }
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(a);
  if (!m) return false;
  const [x, y, z, w] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  if ([x, y, z, w].some((n) => n > 255)) return false;
  if (x === 0 || x === 10 || x === 127) return false;
  if (x === 192 && y === 168) return false;
  if (x === 172 && y >= 16 && y <= 31) return false;
  if (x === 169 && y === 254) return false;
  if (x === 100 && y >= 64 && y <= 127) return false;
  return true;
}

/* ═══════════════ TTL-LRU ＋ 带硬超时抓取 ═══════════════ */

export const E164_GEO_TTL = 24 * 3600 * 1000;
export const E164_WX_TTL = 30 * 60 * 1000;

/** TTL-LRU（Map 插入序＝访问序；命中重插 ⇒ 淘汰最旧；过期 ⇒ null；缺席 ⇒ undefined） */
export function e164CreateCache(max = 300) {
  const m = new Map();
  return {
    size() { return m.size; },
    get(key) {
      const v = m.get(key);
      if (!v) return undefined;
      if (v.exp <= Date.now()) { m.delete(key); return null; }
      m.delete(key);
      m.set(key, v);
      return v.val;
    },
    set(key, val, ttlMs) {
      m.delete(key);
      m.set(key, { val, exp: Date.now() + Math.max(1000, Number(ttlMs) || 60000) });
      if (m.size > max) m.delete(m.keys().next().value);
    },
  };
}

/** 带硬超时的 JSON 抓取（超时/非 2xx/非 JSON/异常 ⇒ null；绝不抛出） */
export async function e164FetchJson(url, opt) {
  const o = opt || {};
  const ms = Number.isFinite(o.timeoutMs) ? o.timeoutMs : 2000;
  const f = o.fetchImpl || ((typeof fetch !== 'undefined') ? fetch : null);
  if (typeof f !== 'function') return null;
  const ac = new AbortController();
  let tm = null;
  // 真·硬超时：与上游 Promise 赛跑（即便上游忽略 abort 信号也绝不悬挂）
  const timeoutP = new Promise((_, rej) => { tm = setTimeout(() => { ac.abort(); rej(new Error('E164_TIMEOUT')); }, ms); });
  try {
    const r = await Promise.race([Promise.resolve().then(() => f(url, { signal: ac.signal, headers: { Accept: 'application/json' } })), timeoutP]);
    if (!r || !r.ok) return null;
    return await Promise.race([r.json(), timeoutP]);
  } catch {
    return null;
  } finally {
    clearTimeout(tm);
  }
}

/* ═══════════════ IP 地理 ═══════════════ */

/**
 * IP ⇒ { city, region, country, countryCode, lat, lon, timezone }（内网/回环/超时/坏形状 ⇒ null）
 * @param {string} ip
 * @param {{fetchImpl?: Function, cache?: {get: Function, set: Function}, timeoutMs?: number}} [opt]
 */
export async function e164ResolveGeo(ip, opt) {
  const o = opt || {};
  if (!e164IsPublicIp(ip)) return null;
  const cache = o.cache;
  // 🆕 E164.1：ipwho 源站本地化（fr / es；zh 与其余 ⇒ en），缓存键含语种
  // zh 例外：ipwho zh-CN 与 Open-Meteo zh 对海外城市均回繁体（如「聖荷西」）⇒ 取英文名，由提示词写成简体标准地名＋流中英文地名守卫
  const langTag = ['fr', 'es'].includes(o.lang) ? o.lang : 'en';
  const hit = cache ? cache.get(`geo:${ip}:${langTag}`) : undefined;
  if (hit !== undefined) return hit;
  const j = await e164FetchJson(`https://ipwho.is/${encodeURIComponent(ip)}?lang=${langTag}`, {
    fetchImpl: o.fetchImpl, timeoutMs: o.timeoutMs == null ? 1500 : o.timeoutMs,
  });
  const lat = j ? Number(j.latitude) : NaN;
  const lon = j ? Number(j.longitude) : NaN;
  const str = (v) => (typeof v === 'string' ? v.trim().slice(0, 40) : '');
  const ok = !!(j && j.success === true && Number.isFinite(lat) && Number.isFinite(lon)
    && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && str(j.city));
  const out = ok ? {
    city: str(j.city), region: str(j.region), country: str(j.country),
    countryCode: typeof j.country_code === 'string' ? String(j.country_code).toUpperCase().slice(0, 2) : '',
    lat, lon, timezone: str(j.timezone),
  } : null;
  // 🆕 E164.1：仅成功结果进长缓存（瞬时超时不得让同城/同 IP 24h 无感知）
  if (cache && out) cache.set(`geo:${ip}:${langTag}`, out, E164_GEO_TTL);
  return out;
}

/** 城市名 ⇒ { name, lat, lon, timezone, country }（Open-Meteo Geocoding；失败 ⇒ null） */
export async function e164GeocodeCity(city, lang, opt) {
  const o = opt || {};
  const c = String(city || '').trim().slice(0, 40);
  if (!c) return null;
  const l = e164Locale(lang);
  const cache = o.cache;
  const key = `gc:${l}:${c.toLowerCase()}`;
  const hit = cache ? cache.get(key) : undefined;
  if (hit !== undefined) return hit;
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(c)}&count=1&language=${l}&format=json`;
  const j = await e164FetchJson(url, { fetchImpl: o.fetchImpl, timeoutMs: o.timeoutMs == null ? 2000 : o.timeoutMs });
  const r = j && Array.isArray(j.results) ? j.results[0] : null;
  const lat = r ? Number(r.latitude) : NaN;
  const lon = r ? Number(r.longitude) : NaN;
  const out = (r && Number.isFinite(lat) && Number.isFinite(lon)) ? {
    name: (typeof r.name === 'string' && r.name) ? r.name.trim().slice(0, 40) : c,
    lat, lon,
    timezone: typeof r.timezone === 'string' ? r.timezone.slice(0, 64) : '',
    country: typeof r.country === 'string' ? r.country.trim().slice(0, 40) : '',
    countryCode: typeof r.country_code === 'string' ? String(r.country_code).toUpperCase().slice(0, 2) : '', // 🆕 E165：国别归属真源
  } : null;
  if (cache && out) cache.set(key, out, E164_GEO_TTL); // 🆕 E164.1：同上，失败不缓存
  return out;
}

/* ═══════════════ 实时气象 ═══════════════ */

/** 六语天气现象字典 */
export const E164_WEATHER_LABEL = Object.freeze({
  clear: { zh: '晴', en: 'Clear', fr: 'Dégagé', es: 'Despejado', th: 'แจ่มใส', vi: 'Quang đãng' },
  partly: { zh: '少云', en: 'Partly cloudy', fr: 'Partiellement nuageux', es: 'Parcialmente nublado', th: 'เมฆบางส่วน', vi: 'Ít mây' },
  overcast: { zh: '阴', en: 'Overcast', fr: 'Couvert', es: 'Cubierto', th: 'ฟ้าครึ้ม', vi: 'Nhiều mây' },
  fog: { zh: '雾', en: 'Fog', fr: 'Brouillard', es: 'Niebla', th: 'หมอก', vi: 'Sương mù' },
  drizzle: { zh: '毛毛雨', en: 'Drizzle', fr: 'Bruine', es: 'Llovizna', th: 'ฝนปรอยๆ', vi: 'Mưa phùn' },
  rain: { zh: '雨', en: 'Rain', fr: 'Pluie', es: 'Lluvia', th: 'ฝน', vi: 'Mưa' },
  snow: { zh: '雪', en: 'Snow', fr: 'Neige', es: 'Nieve', th: 'หิมะ', vi: 'Tuyết' },
  showers: { zh: '阵雨', en: 'Rain showers', fr: 'Averses', es: 'Chubascos', th: 'ฝนซู่', vi: 'Mưa rào' },
  thunder: { zh: '雷暴', en: 'Thunderstorm', fr: 'Orage', es: 'Tormenta', th: 'พายุฝนฟ้าคะนอง', vi: 'Giông' },
});

/** WMO 天气码 ⇒ 现象键（未知 ⇒ null） */
export function e164WeatherKeyOf(code) {
  const c = Number(code);
  if (!Number.isFinite(c)) return null;
  if (c === 0) return 'clear';
  if (c === 1 || c === 2) return 'partly';
  if (c === 3) return 'overcast';
  if (c === 45 || c === 48) return 'fog';
  if (c >= 51 && c <= 57) return 'drizzle';
  if (c >= 61 && c <= 67) return 'rain';
  if (c >= 71 && c <= 77) return 'snow';
  if (c >= 80 && c <= 82) return 'showers';
  if (c >= 85 && c <= 99) return 'thunder';
  return null;
}

/** 天气现象六语标签 */
export function e164WeatherLabel(kind, lang) {
  const row = E164_WEATHER_LABEL[kind];
  return row ? (row[e164Locale(lang)] || row.en) : '';
}

/** Open-Meteo 预报响应归一化（坏形状 ⇒ null） */
export function e164NormalizeWeather(j) {
  const cur = j && j.current;
  const daily = j && j.daily;
  if (!cur || typeof cur.temperature_2m !== 'number') return null;
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : null);
  const head = (arr) => (Array.isArray(arr) && typeof arr[0] === 'number' ? arr[0] : null);
  return {
    temp: num(cur.temperature_2m),
    feels: num(cur.apparent_temperature),
    tmax: head(daily && daily.temperature_2m_max),
    tmin: head(daily && daily.temperature_2m_min),
    code: cur.weather_code == null ? null : Number(cur.weather_code),
    kind: e164WeatherKeyOf(cur.weather_code),
    tomorrowKind: Array.isArray(daily && daily.weather_code) && daily.weather_code.length > 1
      ? e164WeatherKeyOf(daily.weather_code[1]) : null,
    precipProb: head(daily && daily.precipitation_probability_max),
    wind: num(cur.wind_speed_10m),
  };
}

/** 经纬度两位小数网格键 */
export function e164WeatherGridKey(lat, lon) {
  return `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
}

/** 经纬度 ⇒ 实时气象（两位小数网格 30 分钟缓存；失败 ⇒ null） */
export async function e164FetchWeather(lat, lon, opt) {
  const o = opt || {};
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return null;
  const key = `wx:${e164WeatherGridKey(lat, lon)}`;
  const cache = o.cache;
  const hit = cache ? cache.get(key) : undefined;
  if (hit !== undefined) return hit;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${Number(lat).toFixed(2)}&longitude=${Number(lon).toFixed(2)}`
    + '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=2';
  const j = await e164FetchJson(url, { fetchImpl: o.fetchImpl, timeoutMs: o.timeoutMs == null ? 2000 : o.timeoutMs });
  const out = j ? e164NormalizeWeather(j) : null;
  if (cache && out) cache.set(key, out, E164_WX_TTL);
  return out;
}

/** E167：目的地目标日预报缓存（同一网格同一目标日 3h 内复用；失败不缓存） */
export const E164_WXD_TTL = 3 * 60 * 60 * 1000;

/**
 * E167（主公军令 2026-12-11）：经纬度 ⇒ 某一天的日预报（Open-Meteo daily · start_date=end_date=目标日）。
 * 归一化 ⇒ { dateISO, daily:true, code, kind, tmax, tmin, precipProb }；失败/超时/坏形状/日期越界 ⇒ null，绝不抛出。
 * @param {number} lat @param {number} lon
 * @param {string} dateISO 目标日 YYYY-MM-DD（须在未来 16 天预报窗内）
 */
export async function e164FetchDailyForecast(lat, lon, dateISO, opt) {
  const o = opt || {};
  const day = /^\d{4}-\d{2}-\d{2}$/.test(String(dateISO || '')) ? String(dateISO) : '';
  if (!day || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return null;
  const key = `wxd:${e164WeatherGridKey(lat, lon)}:${day}`;
  const cache = o.cache;
  const hit = cache ? cache.get(key) : undefined;
  if (hit !== undefined) return hit;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${Number(lat).toFixed(2)}&longitude=${Number(lon).toFixed(2)}`
    + `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&start_date=${day}&end_date=${day}`;
  const j = await e164FetchJson(url, { fetchImpl: o.fetchImpl, timeoutMs: o.timeoutMs == null ? 2000 : o.timeoutMs });
  const d = j && j.daily;
  const okDay = !!(d && Array.isArray(d.time) && String(d.time[0] || '').slice(0, 10) === day);
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : null);
  const out = okDay ? {
    dateISO: day,
    daily: true,
    code: Array.isArray(d.weather_code) ? Number(d.weather_code[0]) : NaN,
    kind: Array.isArray(d.weather_code) ? e164WeatherKeyOf(d.weather_code[0]) : null,
    tmax: Array.isArray(d.temperature_2m_max) ? num(d.temperature_2m_max[0]) : null,
    tmin: Array.isArray(d.temperature_2m_min) ? num(d.temperature_2m_min[0]) : null,
    precipProb: Array.isArray(d.precipitation_probability_max) ? num(d.precipitation_probability_max[0]) : null,
  } : null;
  if (cache && out && out.tmax != null && out.tmin != null) cache.set(key, out, E164_WXD_TTL);
  return (out && out.tmax != null && out.tmin != null) ? out : null;
}
