/**
 * userNameMemory.mjs —— 用户姓名/昵称静默捕获核（E118-刀一/刀二/刀四 · 主公军令 2026-11-02）
 * ═══════════════════════════════════════════════════════════════════════════
 * 军令钦定：根治灵宠「跨日失忆」——会话历史（dailyChatSession）受当日 24:00
 * 过期管辖，而**用户身份档案永不过期**：
 *   缓存键  ks_familiar_profile_${chartSig}（E49 按盘隔离铁律：与认领档/会话档
 *            同口径绑定星盘签名，严禁全局裸存）
 *   形状    FamiliarUserProfile {
 *             chartSig: string,
 *             displayName: string,     // 提取真名/昵称（1~24 字符）
 *             nameCapturedAt: number,  // 首次捕获毫秒时间戳
 *             updatedAt: number,       // 最近变更毫秒时间戳
 *           }
 * 刀一：多语言姓名意图捕获——中英正则（我叫/叫我/我是/你可以叫我/我的名字是/
 *        喊我 + my name is / i am / call me / i'm），假阳性黑名单熔断
 *        （射手座/男生/单身/程序员/student/single 等状态词绝不误存）。
 * 刀二：档案读写（形状守卫 fail-soft——坏档/隐私模式/写满额一律静默降级，
 *        绝不阻断对话流；normalizeFamiliarRecord 白名单会剥离未知字段 ⇒ 独立键）。
 * 刀四：跨日唤醒首语带名——六语前缀装配器 prependUserName（有名字带名、
 *        无名字原样透传，零 i18n 新键）。
 * 🔴 纪律：纯逻辑核（零 DOM/零 i18n/零网络；storage 注入可单测）；
 *    静态字面量键名；服务端 `_e118DisplayName` 二次形状守卫独立守备。
 */

/** 军令钦定键名：ks_familiar_profile_${chartSig} */
export function userNameProfileKey(chartSig) {
  return `ks_familiar_profile_${String(chartSig || 'anon')}`;
}

/* ═══════════ 刀一：姓名意图捕获（正则 + 假阳性黑名单熔断）═══════════ */

import { readFamiliarRecord, familiarChartSig, extractBirthTruth } from './familiarHome.mjs';

/** 中文口语尾缀虚词（「阿山就好啦」→「阿山」）：循环剥离至稳定 */
const ZH_TAIL_FILLERS = ['就好啦', '就好', '而已', '啦', '呀', '啊', '呢', '吧', '哈', '嘛', '哦', '喽'];

/** 中文假阳性黑名单——状态词/星座/身份词绝不误存为名字（军令钦定口径） */
const ZH_BLACKLIST = new Set([
  '男生', '女生', '男人', '女人', '男孩', '女孩', '帅哥', '美女', '单身', '已婚', '恋爱中',
  '同性恋', '双性恋', '跨性别', '直男', '直女', '程序员', '工程师', '设计师', '老师', '医生',
  '护士', '律师', '学生', '上班族', '打工人', '老板', '富婆', '宅男', '宅女', '社恐', '社牛',
  '射手座', '天蝎座', '白羊座', '金牛座', '双子座', '巨蟹座', '狮子座', '处女座', '天秤座',
  '摩羯座', '水瓶座', '双鱼座', '星座', '中国人', '外国人', '南方人', '北方人', '广东人',
  '上海人', '北京人', '台湾人', '香港人', '本地人', '过来人', '有缘人', '明白人', '懂事',
  '认真', '努力', '开心', '难过', '抱歉', '害羞', '幽默', '浪漫', '专一', '花心',
]);

/** 中文虚词/代词/动词字符——真名里几乎不会出现（「我是真的想你」⇒熔断） */
const ZH_PARTICLE_CHARS = '的了很也很都还想念爱喜欢要会在能没太不和与你我他她它们个对错真假好棒'.split('');

/** 英文假阳性黑名单——状态词/形容词/国别词（军令钦定口径 + 常见后继） */
const EN_BLACKLIST = new Set([
  'a', 'an', 'the', 'male', 'female', 'man', 'woman', 'boy', 'girl', 'guy', 'lady', 'single',
  'married', 'divorced', 'taken', 'student', 'teacher', 'doctor', 'nurse', 'engineer',
  'programmer', 'developer', 'designer', 'lawyer', 'boss', 'worker', 'adult', 'teenager',
  'gay', 'lesbian', 'bisexual', 'trans', 'straight', 'chinese', 'american', 'thai',
  'vietnamese', 'french', 'spanish', 'japanese', 'korean', 'indian', 'foreigner', 'local',
  'fine', 'ok', 'okay', 'good', 'well', 'bad', 'sad', 'happy', 'tired', 'bored', 'lonely',
  'busy', 'free', 'ready', 'done', 'back', 'here', 'sorry', 'glad', 'shy', 'old', 'young',
  'new', 'first', 'last', 'only', 'still', 'just', 'very', 'really', 'so', 'too', 'not',
  'yours', 'mine', 'hers', 'his', 'theirs', 'alone', 'afraid', 'angry', 'upset', 'lost',
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen',
  'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
  'hundred', 'thousand', 'million', 'years', 'old', '岁',
]);

/** 中文捕获模式（按优先级长前缀在前）：叫我 X / 我叫 X / 我是 X / 你可以叫我 X /
 *  我的名字是 X / 名字是 X / 喊我 X —— 捕获组止于标点/空白，≤12 字 */
const ZH_PATTERNS = [
  /(?:你可以叫我|我的昵称是|我的名字是|名字是|名字叫|昵称是|叫我|我叫|我是|喊我)\s*([^，。！？!?;；,.\s]{1,12})/,
];

/** 英文捕获模式（大小写不敏感；捕获组仅字母含重音符，≤20 字符） */
const EN_PATTERNS = [
  /(?:my name is|name's|my nickname is|you can call me|call me|i go by|i am|i'm|im)\s+([A-Za-zÀ-ÖØ-öø-ÿ]{1,20})/i,
];

/* ═══════════ 🐂 E171.9（主公军令 2026-12-22）：六语自报扩充 × 占位词黑名单 × 来源优先级 ═══════════ */

/** 其余 4 语自报句式（拉丁字母候选：含重音/撇号/连字符，单 token 2~20 字符） */
const LATIN = "([A-Za-z\u00C0-\u024F\u1EA0-\u1EF9'’\\-]{2,20})";
const FR_PATTERNS = [new RegExp(`(?:tu peux m'appeler|appelle[- ]moi|je m'appelle|mon surnom est|mon pseudo est)\\s+${LATIN}`, 'i')];
const ES_PATTERNS = [new RegExp(`(?:puedes llamarme|llámame|me llamo|mi apodo es)\\s+${LATIN}`, 'i')];
const TH_PATTERNS = [/(?:เรียกฉันว่า|เรียกผมว่า|ชื่อเล่นฉันคือ|ชื่อเล่นผมคือ|ชื่อของฉันคือ|ชื่อของผมคือ)\s*([^\s，。！？,.!?;：:]{1,20})/];
const VI_PATTERNS = [new RegExp(`(?:biệt danh của (?:mình|tôi) là|gọi (?:mình|tôi) là|tên (?:mình|tôi) là)\\s+${LATIN}`, 'i')];

/** 六语占位词/停用词黑名单（表单与对话入口共用；小写比对） */
const E1719_PLACEHOLDER = new Set([
  // zh
  '我', '本人', '自己', '男', '女', '男方', '女方', '甲方', '乙方', '测试', '用户', '匿名', '无', '空', '主人', 'ta', '他', '她', 'a', 'b',
  // en
  'me', 'myself', 'self', 'user', 'test', 'guest', 'anonymous', 'anon', 'male', 'female', 'person a', 'person b', 'none', 'null', 'n/a',
  // fr
  'moi', 'utilisateur', 'test', 'invité', 'anonyme', 'homme', 'femme',
  // es
  'yo', 'usuario', 'prueba', 'invitado', 'anónimo', 'hombre', 'mujer',
  // th
  'ฉัน', 'ผม', 'ผู้ใช้', 'ทดสอบ', 'ไม่ระบุ',
  // vi（「người dùng」「ẩn danh」按单词再拆一份，防单 token 命中）
  'tôi', 'mình', 'người dùng', 'khách', 'ẩn danh', 'nam', 'nữ', 'người', 'dùng', 'ẩn', 'danh',
]);

const hasCJK = (s) => /[\u3400-\u9fff\u3005]/.test(s);
const isThai = (s) => /[\u0E00-\u0E7F]/.test(s);

/**
 * 昵称清洗闸（表单/对话/云端回读三入口共用）：去控制字符、压空白、剥首尾标点，
 * 拦截占位词，并按「含中文/泰文 1~8 字；其余 2~20 字符」限长。
 * @returns {string|null} 清洗后的昵称；不合规 ⇒ null
 */
export function sanitizeUserName(name) {
  if (typeof name !== 'string') return null;
  let s = name.replace(/[\x00-\x1f\x7f]/g, '').replace(/\s+/g, ' ').trim();
  if (/[{}[\]"\\]/.test(s)) return null; // 结构字符/引号/反斜杠 ⇒ 非昵称（坏 JSON 档亦落此熔断）
  const EDGE = /^[\s\-–—_·,，.。!！?？'‘’"“”`~@#$%^&*+=<>\[\]{}()（）「」『』【】;；:：]+|[\s\-–—_·,，.。!！?？'‘’"“”`~@#$%^&*+=<>\[\]{}()（）「」『』【】;；:：]+$/g;
  s = s.replace(EDGE, '').replace(EDGE, '');
  if (!s) return null;
  if (E1719_PLACEHOLDER.has(s.toLowerCase())) return null;
  if (hasCJK(s) || isThai(s)) return s.length <= 8 ? s : null;
  return (s.length >= 2 && s.length <= 20) ? s : null;
}

/** 拉丁候选校验（fr/es/vi 新通道；原样保留大小写与重音，黑名单＋占位词熔断） */
function latinCandidateOk(tok) {
  const s = String(tok || '').replace(/^['’\\-]+|['’\\-]+$/g, '');
  return (sanitizeUserName(s) && !EN_BLACKLIST.has(s.toLowerCase())) ? s : null;
}

/** 泰文候选校验（剥尾缀语气词 นะ/ครับ/ค่ะ/จ้ะ；占位词熔断） */
function thCandidateOk(tok) {
  const s = String(tok || '').replace(/(?:นะ|ครับ|ค่ะ|จ้ะ|ล่ะ)+$/, '');
  return (sanitizeUserName(s) && !/[\d{}[\]"\\]/.test(s)) ? s : null;
}

/** 剥离中文尾缀虚词（循环至稳定：「阿山就好啦」→「阿山」） */
function stripZTail(tok) {
  let s = tok;
  for (let i = 0; i < 4; i++) {
    let changed = false;
    for (const f of ZH_TAIL_FILLERS) {
      if (s.length > f.length && s.endsWith(f)) { s = s.slice(0, -f.length); changed = true; break; }
    }
    if (!changed) break;
  }
  return s;
}

/** 中文候选词熔断校验：黑名单 / 虚词字符 / 长度（真名 ≤ 8 个 CJK 字符） */
function zhCandidateOk(tok) {
  if (!tok) return null;
  const s = stripZTail(String(tok));
  if (!s) return null;
  if (s.length < 1 || s.length > 8) return null;
  if (ZH_BLACKLIST.has(s)) return null;
  for (const ch of s) if (ZH_PARTICLE_CHARS.includes(ch)) return null;
  if (ZH_BLACKLIST.has(s)) return null;
  return s;
}

/** 英文候选词熔断校验：黑名单 / 长度（1~20 字母）＋首字母规范化 */
function enCandidateOk(tok) {
  if (!tok) return null;
  const s = String(tok).trim();
  if (s.length < 1 || s.length > 20) return null;
  if (EN_BLACKLIST.has(s.toLowerCase())) return null;
  if (/^[a-z]+$/.test(s) && s.length <= 2) return null; // 「I am ok」类两字母小写短词熔断
  // 仅保留首字母大写 + 其余小写的规范形态（Emma / North / ALICE → Alice）
  const norm = s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  if (EN_BLACKLIST.has(norm.toLowerCase())) return null;
  return norm;
}

/**
 * 刀一主函数：从用户消息提取姓名/昵称意图（静默捕获）。
 * @param {string} text 用户消息原文
 * @returns {string|null} 提取出的名字（已熔断校验）；无意图/假阳性 ⇒ null
 */
export function extractUserNameIntent(text) {
  const raw = (typeof text === 'string') ? text : '';
  if (!raw || raw.length > 300) return null;
  // ① 中文模式
  for (const p of ZH_PATTERNS) {
    const m = raw.match(p);
    if (m) {
      const ok = zhCandidateOk(m[1]);
      if (ok && sanitizeUserName(ok)) return ok;
    }
  }
  // ② 英文模式
  for (const p of EN_PATTERNS) {
    const m = raw.match(p);
    if (m) {
      const ok = enCandidateOk(m[1]);
      if (ok && sanitizeUserName(ok)) return ok;
    }
  }
  // ③~⑥ E171.9：法/西/泰/越自报句式
  for (const [pats, ok] of [[FR_PATTERNS, latinCandidateOk], [ES_PATTERNS, latinCandidateOk], [TH_PATTERNS, thCandidateOk], [VI_PATTERNS, latinCandidateOk]]) {
    for (const p of pats) {
      const m = raw.match(p);
      if (m) {
        const got = ok(m[1]);
        if (got) return got;
      }
    }
  }
  return null;
}

/* ═══════════ 刀二：身份档案持久化（永不过期 · 形状守卫 fail-soft）═══════════ */

/** 来源优先级：chat（对话亲口）＞ form（缘分表单本人栏）＞ cloud（云端回读）；仅 chat 构成锁定 */
export const USER_NAME_SOURCES = Object.freeze(['chat', 'form', 'cloud']);

/** 档案形状守卫：chartSig 严格相等 + displayName 1~24 字符 + 时间戳有限数 + 来源合法 */
function profileOk(v, chartSig) {
  return !!(v && typeof v === 'object'
    && String(v.chartSig || '') === String(chartSig || '')
    && typeof v.displayName === 'string'
    && v.displayName.trim().length >= 1 && v.displayName.trim().length <= 24
    && (v.source === undefined || USER_NAME_SOURCES.includes(v.source))
    && Number.isFinite(Number(v.nameCapturedAt))
    && Number.isFinite(Number(v.updatedAt)));
}

/**
 * 读档（开舱/发送时）——永不过期；无档/坏档/隐私模式 ⇒ null。
 * @param {Storage|null} store localStorage 注入
 * @param {string} chartSig 星盘签名（档案按盘隔离真源）
 */
/** 解析原始存储值：对象档（旧档无 source ⇒ 视同 chat，E118 时代仅对话可写）/ 旧版纯字符串昵称 */
function parseProfile(raw, chartSig) {
  let v;
  try { v = JSON.parse(raw); } catch { v = raw; }
  if (typeof v === 'string') {
    const n = sanitizeUserName(v);
    return n ? { chartSig: String(chartSig || ''), displayName: n, source: 'chat', nameCapturedAt: 0, updatedAt: 0 } : null;
  }
  return profileOk(v, chartSig) ? v : null;
}

export function readUserNameProfile(store, chartSig) {
  try {
    if (!store || typeof store.getItem !== 'function') return null;
    const raw = store.getItem(userNameProfileKey(chartSig));
    if (!raw) return null;
    const v = parseProfile(raw, chartSig);
    if (!v) { store.removeItem(userNameProfileKey(chartSig)); return null; }
    return {
      chartSig: String(v.chartSig),
      displayName: String(v.displayName).trim(),
      source: v.source || 'chat',
      nameCapturedAt: Number(v.nameCapturedAt),
      updatedAt: Number(v.updatedAt),
    };
  } catch {
    try { if (store && typeof store.removeItem === 'function') store.removeItem(userNameProfileKey(chartSig)); } catch { /* noop */ }
    return null; // 坏 JSON/隐私模式 ⇒ 即弃即清（fail-soft）
  }
}

/**
 * 写档（捕获命中即静默写入；改名 ⇒ 覆写并刷新 updatedAt，nameCapturedAt 留初值）。
 * @returns {boolean} 写入成败（写满额/隐私模式 ⇒ false，绝不抛错阻断对话）
 */
export function writeUserNameProfile(store, chartSig, displayName, now = Date.now()) {
  return rememberUserName(store, chartSig, displayName, 'chat', now);
}

/**
 * 🐂 E171.9 来源优先级写闸（唯一写入口）：
 *   chat  —— 用户在对话里亲口交代/改口，最高优先，可覆盖既有 form/cloud；
 *   form  —— 缘分表单「本人昵称」单向同步；本地已有 chat 锁定昵称时禁止覆盖；
 *   cloud —— 云端回读回填，仅在本机无档时补空，绝不顶替任何本机已有昵称。
 * @param {Storage|null} store
 * @param {string} chartSig 星盘签名（按盘隔离）
 * @param {string} displayName 候选昵称（过 sanitizeUserName 清洗闸）
 * @param {'chat'|'form'|'cloud'} [source]
 * @param {number} [now]
 * @returns {boolean} 是否落档成功（占位词/被锁/隐私模式/写满额 ⇒ false，不抛错）
 */
export function rememberUserName(store, chartSig, displayName, source = 'chat', now = Date.now()) {
  try {
    if (!store || typeof store.setItem !== 'function') return false;
    const src = USER_NAME_SOURCES.includes(source) ? source : 'chat';
    const name = sanitizeUserName(displayName);
    if (!name) return false;
    const prev = readUserNameProfile(store, chartSig);
    if (prev) {
      const rank = { chat: 3, form: 2, cloud: 1 };
      if (rank[src] < rank[prev.source]) {
        if (prev.displayName !== name) return false; // chat 锁：form/cloud 不得顶掉对话自报；cloud 不得顶替任何本机昵称
        return true; // 同名而来源更低 ⇒ 幂等，不改写来源、不降级
      }
    }
    const profile = {
      chartSig: String(chartSig || 'anon'),
      displayName: name,
      source: src,
      nameCapturedAt: (prev && prev.nameCapturedAt) ? prev.nameCapturedAt : Number(now),
      updatedAt: Number(now),
    };
    store.setItem(userNameProfileKey(chartSig), JSON.stringify(profile));
    return true;
  } catch {
    return false; // iOS 无痕/写满额 ⇒ 静默降级（对话流绝不因此中断）
  }
}

/**
 * 昵称档案所用的星盘签名——与对话舱开舱口径逐字同构（FamiliarChatSheet：认领档签名优先
 * ＞ 本命真值推导 ＞ anon），保证缘分表单写入的昵称能被对话舱同键读到。
 * @param {Storage|null} store
 * @param {string} [search] window.location.search
 * @returns {string}
 */
export function resolveUserNameChartSig(store, search) {
  try {
    const famRec = readFamiliarRecord(store, 'ks_familiar');
    if (famRec && typeof famRec.chartSig === 'string' && famRec.chartSig) return famRec.chartSig;
    const bt = extractBirthTruth(String(search || ''), store);
    if (bt) return familiarChartSig({ birthDate: bt.birthDate, birthTime: bt.birthTime || '', lat: bt.lat, lon: bt.lon, tz: bt.tz });
  } catch { /* 隐私模式 ⇒ anon 共享档兜底 */ }
  return 'anon';
}

/**
 * 🐂 E171.9 缘分表单「本人昵称」单向同步（双人严格隔离——本函数只接收本人栏一个参数，
 * 对方/TA 栏昵称在调用方即不传入，物理上无法渗入）。
 * @returns {boolean}
 */
export function syncFormSelfName(store, search, selfName, now = Date.now()) {
  return rememberUserName(store, resolveUserNameChartSig(store, search), selfName, 'form', now);
}

/* ═══════════ 刀四：跨日唤醒首语带名（六语前缀装配 · 零 i18n 新键）═══════════ */

/** 六语称谓分隔符（军令钦定同构模板）：zh「，」/ en-fr-es「, 」/ vi「 ơi, 」/ th 空格 */
const LANG_PREFIX_SEP = {
  zh: '，',
  en: ', ',
  fr: ', ',
  es: ', ',
  th: ' ',
  vi: ' ơi, ',
};

/**
 * 刀四主函数：跨日首语带名前缀装配。
 * @param {string} lang 当前语种（zh/en/fr/es/th/vi；未知 ⇒ 逗号通用）
 * @param {string} userName 已捕获的用户名字；空 ⇒ 原样透传（无名字兜底＝今日现行为）
 * @param {string} base helloDaily 基础句（dailyFortune {{color}}/{{num}} 插值后）
 * @returns {string} 「North，新的一天，星轨又为你转动啦！…」同构六语
 */
export function prependUserName(lang, userName, base) {
  const b = String(base || '');
  const n = String(userName || '').trim();
  if (!n || n.length > 24) return b;
  const sep = LANG_PREFIX_SEP[lang] || ', ';
  return `${n}${sep}${b}`;
}

/* ═══════════ 🆕 E142.1-刀二（主公军令 2026-11-17）：唤名三重熔断客户端核 ═══════════
 * 军令口径：①单条回复名字 ≤1 次；②每日最多 2 次配额（按用户本地自然日
 *   YYYY-MM-DD 记 nameCallCount，本地+服务端双层记账）；③仅极值情绪（罗盘
 *   五原型——非常失落/非常兴奋族）在场且配额未满才允许唤名；超配静默剥离。
 * 🔴 纪律：纯逻辑核（storage 注入可单测；零 DOM/零网络）；fail-soft 写满额。 */

/** 每日唤名配额上限（军令钦定 2 次） */
export const NAME_CALL_LIMIT = 2;

/** 当日唤名计数存档键（localStorage：{ date: 'YYYY-MM-DD', count: N }） */
const NAME_CALLS_KEY = 'ks_familiar_name_calls';

/** 极值情绪门：罗盘五原型（低落/焦躁/想念＝非常失落族；灿烂/感恩＝非常兴奋族）
 *  ⇒ 允许唤名；无情绪/坏键 ⇒ false（平时常规问答禁喊名）。 */
export function extremeMoodForName(mood) {
  return ['melancholy', 'agitated', 'longing', 'radiant', 'grateful']
    .indexOf(String(mood || '')) !== -1;
}

/**
 * 读当日唤名计数（本地记账面；服务端权威面走 chat body 随行＋done 帧回传取 max）。
 * @param {Storage|null} store localStorage 注入
 * @param {string} dateKey 今日本地日期键 YYYY-MM-DD
 * @returns {number} 当日已唤名次数（无档/坏档/异日档 ⇒ 0）
 */
export function readNameCallCount(store, dateKey) {
  try {
    if (!store || typeof store.getItem !== 'function') return 0;
    if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return 0;
    const v = JSON.parse(store.getItem(NAME_CALLS_KEY) || 'null');
    if (!v || typeof v !== 'object' || String(v.date) !== dateKey) return 0;
    const c = Number(v.count);
    return (Number.isFinite(c) && c >= 0 && c <= 99) ? Math.floor(c) : 0;
  } catch {
    return 0; // 坏 JSON/隐私模式 ⇒ 视同 0（fail-soft）
  }
}

/**
 * 唤名计数 +1（名字-bearing 首句/锦囊生成即计一次；服务端回复权威计数由
 * syncNameCallCount 回写）。写满额/隐私 ⇒ 静默 false。
 * @returns {number} 写后计数（失败 ⇒ 原值）
 */
export function bumpNameCallCount(store, dateKey) {
  const cur = readNameCallCount(store, dateKey);
  const next = Math.min(cur + 1, 99);
  try {
    if (!store || typeof store.setItem !== 'function') return cur;
    if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return cur;
    store.setItem(NAME_CALLS_KEY, JSON.stringify({ date: dateKey, count: next }));
    return next;
  } catch {
    return cur; // iOS 无痕/写满额 ⇒ 静默降级
  }
}

/**
 * 服务端权威计数回写（done 帧 nameQuota；仅向上取 max——防服务端重启清零
 * 拉低本地记账）。
 * @param {number} count 服务端有效计数
 * @returns {number} 写后计数
 */
export function syncNameCallCount(store, dateKey, count) {
  const cur = readNameCallCount(store, dateKey);
  const incoming = (Number.isFinite(Number(count)) && Number(count) >= 0 && Number(count) <= 99)
    ? Math.floor(Number(count)) : cur;
  const next = Math.max(cur, incoming);
  if (next === cur) return cur;
  try {
    if (!store || typeof store.setItem !== 'function') return cur;
    if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return cur;
    store.setItem(NAME_CALLS_KEY, JSON.stringify({ date: dateKey, count: next }));
    return next;
  } catch {
    return cur;
  }
}

