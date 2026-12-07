/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🏙 E164 CITY-MEMORY（主公军令 2026-12-07）：常驻地记忆 × 换季关怀提示纯逻辑核
 * ═══════════════════════════════════════════════════════════════════════════
 *   · e164ExtractCity —— 用户亲口告知所在城市（六语；fail-closed 泛指词 ⇒ null）
 *   · e164ResolveCity —— 常驻地优先级：亲口告知 ＞ 已存城市 ＞ IP 推断
 *   · e164CareAdvice —— 昼夜温差/添衣/降水/风速/换季关怀提示（六语）
 * ═══════════════════════════════════════════════════════════════════════════
 */
import { e164Locale } from './e164CompanionIntellect.mjs';

/** 泛指处所黑名单（多语小写；命中 ⇒ 不是城市） */
const E164_CITY_STOP = new Set([
  '这里', '这边', '这个地方', '家里', '家', '外面', '公司', '路上', '单位', '学校', '酒店', '室内', '房间', '床上', '办公室', '外地', '国外', '车上', '机场', '车站', '医院', '店里',
  'home', 'house', 'work', 'office', 'bed', 'school', 'town', 'city', 'the', 'a', 'an', 'mood', 'love', 'meeting', 'need', 'fact', 'touch', 'front', 'crisis', 'hurry', 'rush',
  'maison', 'bureau', 'travail', 'casa', 'oficina', 'cama', 'trabajo', 'บ้าน', 'ที่นี่', 'นี่', 'ตรงนี้', 'ที่ทำงาน', 'โรงแรม', 'ข้างนอก', 'ห้อง',
  'nhà', 'đây', 'nơi này', 'văn phòng', 'trường', 'khách sạn', 'phòng',
]);

function cleanCity(raw) {
  let s = String(raw || '').replace(/[，。,.!?！？;；:：'"「」『』“”]/g, '').trim();
  s = s.replace(/(?:市|区|县)$/, '').replace(/(?:呢|啊|呀|哦|吧|嘛|了)+$/, '').trim();
  if (!s || s.length < 2 || s.length > 24) return '';
  if (E164_CITY_STOP.has(s.toLowerCase())) return '';
  return s;
}

/** 「我在成都」类句式（六语；捕获组＝城市名） */
const E164_CITY_RES = {
  zh: [
    /(?:我(?:现在|目前|今天|这些天|最近)?(?:正)?(?:在|住在|身在|身处|待在|来到了?|到了)|坐标(?:是|在)?|人在)\s*([^，。,.\s!！?？]{2,12}?)(?=[，。,.\s!！?？]|这边|这里|呢|啊|呀|哦|工作|出差|旅游|生活|定居|下雨|天气|上班|$)/,
  ],
  en: [/\b(?:[Ii]'?m|[Ii] am|[Ii]m|[Ii] live in|living in|staying in|based in|currently in|[Ww]e'?re|[Ww]e are|[Ii]'?m visiting)\s+(?:in\s+)?([A-Z][\p{L}\p{M}.'-]+(?:\s[A-Z][\p{L}\p{M}.'-]+){0,2})\b/u],
  fr: [/\b(?:[Jj]e suis|j'?habite|[Jj]e vis|actuellement à|basé à|basée à)\s+(?:à\s+|dans\s+)?([A-ZÀ-ÖØ-Þ][\p{L}\p{M}.'-]+(?:\s[A-ZÀ-ÖØ-Þ][\p{L}\p{M}.'-]+){0,2})\b/u],
  es: [/\b(?:estoy en|vivo en|me quedo en|actualmente en)\s+([A-ZÁ-ÚÑÜ][\p{L}\p{M}.'-]+(?:\s[A-ZÁ-ÚÑÜ][\p{L}\p{M}.'-]+){0,2})\b/u],
  th: [/(?:ฉัน|ผม|ดิฉัน|เรา)?(?:อยู่ที่|อยู่ใน|ตอนนี้อยู่|อยู่|มาที่|พักที่)\s*([^\s，。,.!?！？]{2,20})/],
  vi: [/\b(?:tôi|mình|em|anh|chị)?\s*(?:đang\s+)?(?:ở\s+(?:tại\s+)?|tại\s+|đang sống ở\s+)([A-ZÀ-Ỹ][\p{L}\p{M}.'-]+(?:\s[A-ZÀ-Ỹ][\p{L}\p{M}.'-]+){0,2})\b/u],
};

/** 用户亲口告知所在城市（六语；泛指词/黑名单 ⇒ null） */
export function e164ExtractCity(text, lang) {
  const s = String(text || '').trim();
  if (!s || s.length > 300) return null;
  for (const re of (E164_CITY_RES[e164Locale(lang)] || [])) {
    const m = re.exec(s);
    if (m) {
      const c = cleanCity(m[1]);
      if (c) return c;
    }
  }
  return null;
}

/** 活跃城市写入（localStorage ks_active_city——E163 既有灵宠记忆字段，此前无写入方；≤40 字，空串不写） */
export function writeActiveCity(store, city) {
  const c = String(city == null ? '' : city).trim().slice(0, 40);
  if (!c || !store || typeof store.setItem !== 'function') return false;
  try { store.setItem('ks_active_city', c); return true; } catch { return false; }
}

/** 常驻地优先级：亲口告知 ＞ 已存城市 ＞ IP 推断（全空 ⇒ null） */
export function e164ResolveCity(p) {
  const o = p || {};
  const pick = (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 40) : null);
  const stated = pick(o.stated);
  if (stated) return { city: stated, source: 'user' };
  const saved = pick(o.saved);
  if (saved) return { city: saved, source: 'user' };
  const ip = pick(o.ip);
  if (ip) return { city: ip, source: 'ip' };
  return null;
}

/** 关怀提示模板（六语；{d} 温差 / {t} 温度 / {p} 降水概率 / {w} 风速） */
const E164_CARE = {
  zh: ['昼夜温差 {d}℃，早晚记得添一件', '最低 {t}℃，注意保暖', '最高 {t}℃，午后注意防晒补水', '降水概率 {p}%，出门带把伞', '风速 {w} km/h，风有点大', '换季时节，留意随温差添减衣物'],
  en: ['Day-night swing of {d}°C — add a layer morning and evening', 'Low of {t}°C today — keep warm', 'High of {t}°C today — shade and water in the afternoon', '{p}% chance of rain — bring an umbrella', 'Wind around {w} km/h — a bit gusty', 'The season is turning — layer up or down with the temperature'],
  fr: ['Écart jour/nuit de {d}°C — une couche en plus matin et soir', 'Minimum de {t}°C aujourd’hui — couvrez-vous', 'Maximum de {t}°C aujourd’hui — ombre et hydratation l’après-midi', '{p}% de chances de pluie — prenez un parapluie', 'Vent autour de {w} km/h — un peu rafaleux', 'La saison change — adaptez vos couches aux écarts'],
  es: ['Oscilación día-noche de {d}°C — una capa extra mañana y tarde', 'Mínima de {t}°C hoy — abrígate', 'Máxima de {t}°C hoy — sombra y agua por la tarde', '{p}% de probabilidad de lluvia — lleva paraguas', 'Viento de unos {w} km/h — algo racheado', 'La temporada está cambiando — ajusta capas según la temperatura'],
  th: ['อุณหภูมิกลางวัน-กลางคืนต่างกัน {d}°C เช้าเย็นใส่เสื้อเพิ่มชั้น', 'ต่ำสุดวันนี้ {t}°C ระวังหนาว', 'สูงสุดวันนี้ {t}°C บ่ายๆ กันแดดและดื่มน้ำเยอะ', 'โอกาสฝนตก {p}% พกร่มไปด้วย', 'ลมประมาณ {w} km/h แรงพอสมควร', 'กำลังเปลี่ยนฤดู ใส่เสื้อเพิ่มลดตามอุณหภูมิ'],
  vi: ['Độ lệch ngày-đêm {d}°C — thêm một lớp áo lúc sáng và tối', 'Thấp nhất hôm nay {t}°C — giữ ấm nhé', 'Cao nhất hôm nay {t}°C — che nắng và uống đủ nước', 'Khả năng mưa {p}% — mang theo ô', 'Gió khoảng {w} km/h — hơi mạnh', 'Đang giao mùa — thêm bớt lớp áo theo nhiệt độ'],
};

/** 逐条关怀提示（最多 3 条；无气象 ⇒ []） */
export function e164CareAdvice(w, lang, seasonPhase) {
  if (!w) return [];
  const T = E164_CARE[e164Locale(lang)];
  const r1 = (v) => Math.round(Number(v) * 10) / 10;
  const out = [];
  const wet = w.kind === 'rain' || w.kind === 'showers' || w.kind === 'thunder' || w.kind === 'snow' || w.kind === 'drizzle';
  if (typeof w.tmax === 'number' && typeof w.tmin === 'number' && w.tmax - w.tmin >= 8) out.push(T[0].replace('{d}', String(r1(w.tmax - w.tmin))));
  else if (typeof w.tmin === 'number' && w.tmin <= 5) out.push(T[1].replace('{t}', String(r1(w.tmin))));
  else if (typeof w.tmax === 'number' && w.tmax >= 30) out.push(T[2].replace('{t}', String(r1(w.tmax))));
  if (typeof w.precipProb === 'number' && w.precipProb >= 40) out.push(T[3].replace('{p}', String(Math.round(w.precipProb))));
  else if (wet) out.push(T[3].replace('{p}', String(Math.round(w.precipProb == null ? 60 : w.precipProb))));
  if (typeof w.wind === 'number' && w.wind >= 30) out.push(T[4].replace('{w}', String(Math.round(w.wind))));
  if (seasonPhase === 0) out.push(T[5]);
  return out.slice(0, 3);
}
