import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
// @ts-ignore —— familiarHome.mjs 为纯 JS 逻辑核（E49 星盘签名真源）
import { familiarChartSig } from '../lib/familiarHome.mjs';

// ═══════════════════════════════════════════════════════════════════════════
// 🐾 E34-B5 · 灵宠选择器（原方案二：免费 4 项 → 选灵宠 → 带路进首页）
//
//   🔒 E48（主公亲令 2026-10-14）: 免费漏斗已按新商业门禁收口 ——
//      未付 $4.99（locked=true）点击任意角色卡一律拦截（Toast + 滚动引导），
//      严禁写入领养状态、严禁跳转；仅已解锁态方可真正契约。
//
//   🔴 产品定调（主公 2026-10-09 澄清）：全站只有 **2 个 IP 名**
//      （Sophia / Milo），四象只是「同一 IP 的两种关系人格」——
//        男用户：Sophia=善良女友 · Milo=铁哥们儿
//        女用户：Sophia=闺蜜     · Milo=帅气男友
//      ❗刻意**不采集用户性别**，由用户直接选关系（军师裁决「方案 b」）。
//
//   🔴 关系模式唯一真源在 astro/familiar_engine.py::RELATION_MODES；
//      本组件的 RELATION_CARDS 是 UI 呈现副本，闸门 audit-e34 断言同源。
//
//   🔴 入参只含「出生时空 + 关系模式」——与财富线解耦（军师圣旨），
//      故本组件将来可被合婚流直接复用。
// ═══════════════════════════════════════════════════════════════════════════

export type RelationMode = 'girlfriend' | 'buddy' | 'bestie' | 'boyfriend';

interface RelationCard {
  mode: RelationMode;
  ip: 'Sophia' | 'Milo';
  /** 关系层主色（与 familiar_engine.RELATION_PALETTE 同值） */
  accent: string;
  accent2: string;
  /** 骨架 skinId（与 RELATION_PALETTE 同值；B1 先只用于色彩，B2 接 Spine） */
  skin: string;
}

export const RELATION_CARDS: RelationCard[] = [
  { mode: 'girlfriend', ip: 'Sophia', accent: '#F4B8CE', accent2: '#E8C79A', skin: 'sophia_girlfriend' },
  { mode: 'bestie',     ip: 'Sophia', accent: '#9FE1CB', accent2: '#F4C0D1', skin: 'sophia_bestie' },
  { mode: 'buddy',      ip: 'Milo',   accent: '#D9A441', accent2: '#4FA8E0', skin: 'milo_buddy' },
  { mode: 'boyfriend',  ip: 'Milo',   accent: '#D4AF37', accent2: '#2B2F3A', skin: 'milo_boyfriend' },
];

export const FAMILIAR_LS_KEY = 'ks_familiar';

export interface FamiliarProfile {
  name: string;
  relation_mode: RelationMode;
  body_type: string;
  texture: string;
  crystal_color: string;
  eye_color: string;
  [k: string]: unknown;
}

interface FamiliarPickerProps {
  birthDate: string;
  birthTime: string;
  lat: number;
  lon: number;
  tz: string;
  /** 🔒 E48（主公亲令 2026-10-14）: 未付 $4.99 ⇒ true，点击角色卡一律拦截 */
  locked?: boolean;
  /** 🔒 E48: 拦截时回调（Toast 提示 + 平滑滚动至解锁按钮），由宿主页注入 */
  onLockedTap?: () => void;
  onAdopted?: (profile: FamiliarProfile, persisted: boolean) => void;
}

const FamiliarPicker: React.FC<FamiliarPickerProps> = ({ birthDate, birthTime, lat, lon, tz, locked = false, onLockedTap, onAdopted }) => {
  const { t } = useTranslation();
  const [pending, setPending] = useState<RelationMode | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const adopt = async (card: RelationCard) => {
    // 🔒 E48（主公亲令 2026-10-14）: 未付费门禁 —— 严禁写入领养状态、严禁跳转、
    //    严禁触达 /api/familiar/adopt（双保险：点击处与 adopt 入口各拦一道）。
    if (locked) {
      if (onLockedTap) onLockedTap();
      return;
    }
    if (pending) return;
    setPending(card.mode);
    setErr(null);
    try {
      // 🛡️ 有登录态则带上 token ⇒ 后端正规 upsert 落库；
      //    无登录态后端**只算不存**（fail-closed），前端本地带路。
      let authHeader: Record<string, string> = {};
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) authHeader.Authorization = `Bearer ${session.access_token}`;
      } catch (_) { /* 未配 Supabase ⇒ 匿名领养 */ }

      const res = await fetch('/api/familiar/adopt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader },
        body: JSON.stringify({
          birthDate,
          birthTime,
          lat,
          lon,
          tz,
          relationMode: card.mode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data && data.code === 'COMPANION_LOCKED') {
        // 🩹 E165.1（主公军令 2026-12-09）：灵宠已永久锁死 ⇒ 服务端 409 硬防御；前端体面告知（内联六语，零 i18n 基准扰动）
        const _e1651L = String((typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) || 'en').slice(0, 2);
        setErr(_e1651L === 'zh' ? '你的灵宠已永久认领，无法更换' : _e1651L === 'en' ? 'Your companion is permanently locked and cannot be changed' : _e1651L === 'es' ? 'Tu compañero quedó fijado para siempre y no se puede cambiar' : _e1651L === 'fr' ? 'Ton compagnon est lié pour toujours et ne peut pas être changé' : _e1651L === 'th' ? 'คู่หูของเธอผูกพันถาวรแล้ว เปลี่ยนไม่ได้' : 'Bạn đồng hành đã được gắn bó vĩnh viễn, không thể thay đổi');
        return;
      }
      if (!res.ok || !data || !data.success || !data.profile) {
        throw new Error((data && data.code) || `HTTP ${res.status}`);
      }
      const profile = data.profile as FamiliarProfile;
      // 本地持久化（无 localStorage 持久化铁律的**唯一例外**：灵宠档案须跨刷新留存）
      // 🔒 E49（主公亲令 2026-10-14）: 档案必带星盘签名 —— 换盘即失效，严禁全局裸存串味
      try {
        localStorage.setItem(FAMILIAR_LS_KEY, JSON.stringify({
          profile,
          triad: data.triad || null,
          persisted: !!data.persisted,
          adoptedAt: new Date().toISOString(),
          chartSig: familiarChartSig({ birthDate, birthTime, lat, lon, tz }),
        }));
      } catch (_) { /* 隐私模式忽略 */ }
      setDone(profile.name);
      if (onAdopted) onAdopted(profile, !!data.persisted);
    } catch (e) {
      console.error('[E34-B5] familiar adopt failed:', e);
      setErr(t('familiar.error'));
    } finally {
      setPending(null);
    }
  };

  if (done) {
    return (
      <div style={S.doneBox}>
        <span style={{ fontSize: '20px' }}>🐾</span>
        <span style={{ fontSize: '13px', color: '#D4AF37', fontWeight: 700 }}>
          {t('familiar.adopted')} · {done}
        </span>
      </div>
    );
  }

  const byIp = (ip: 'Sophia' | 'Milo') => RELATION_CARDS.filter((c) => c.ip === ip);
  // 🛡️ URL 直读（E24⑤/P0-1 同款）：URL 显式带 birthTime ⇒ 视为已提供精准时间
  const hasExplicitBirthTime = !!new URLSearchParams(window.location.search).get('birthTime');

  return (
    <div style={S.wrap}>
      <div style={S.head}>
        <div style={S.title}>🐾 {t('familiar.title')}</div>
        <div style={S.sub}>{t('familiar.subtitle')}</div>
      </div>

      <div style={S.grid}>
        {(['Sophia', 'Milo'] as const).map((ip) => (
          <div key={ip} style={S.ipCol}>
            <div style={{ ...S.ipName, color: ip === 'Sophia' ? '#F4B8CE' : '#D9A441' }}>{ip}</div>
            {byIp(ip).map((card) => (
              <button
                key={card.mode}
                onClick={() => adopt(card)}
                disabled={!!pending}
                style={{
                  ...S.cardBtn,
                  borderColor: card.accent,
                  background: `linear-gradient(135deg, ${card.accent}22, ${card.accent2}14)`,
                  opacity: pending && pending !== card.mode ? 0.45 : 1,
                }}
              >
                <span style={{ ...S.cardName, color: card.accent }}>
                  {pending === card.mode ? t('familiar.adopting') : t(`familiar.${card.mode}`)}
                </span>
                <span style={S.cardDesc}>{t(`familiar.${card.mode}Desc`)}</span>
              </button>
            ))}
          </div>
        ))}
      </div>

      {err && <div style={S.err}>{err}</div>}
      {/* 🛠️ 主公令 2026-10-12：降级告知**条件渲染**——仅当 URL 未显式携带出生时间才提示
          （旧写法无条件渲染 ⇒ 提供了时间的用户也看到「降级」字样，造成困惑） */}
      {!hasExplicitBirthTime && <div style={S.note}>{t('familiar.degradedNote')}</div>}
    </div>
  );
};

const S: Record<string, React.CSSProperties> = {
  wrap: {
    marginTop: '16px', padding: '16px 14px', borderRadius: '14px',
    background: 'rgba(212,175,55,0.05)', border: '1px solid rgba(212,175,55,0.22)',
  },
  head: { marginBottom: '12px', textAlign: 'center' },
  title: { fontSize: '14px', fontWeight: 800, color: '#D4AF37', marginBottom: '4px' },
  sub: { fontSize: '11px', color: '#8B8778', lineHeight: 1.5 },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' },
  ipCol: { display: 'flex', flexDirection: 'column', gap: '8px' },
  ipName: { fontSize: '12px', fontWeight: 800, letterSpacing: '0.06em', textAlign: 'center' },
  cardBtn: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px',
    padding: '10px 8px', borderRadius: '10px', border: '1px solid', cursor: 'pointer',
    transition: 'opacity 0.2s',
  },
  cardName: { fontSize: '12px', fontWeight: 700 },
  cardDesc: { fontSize: '10px', color: '#8B8778', textAlign: 'center', lineHeight: 1.4 },
  err: { marginTop: '10px', fontSize: '11px', color: '#F87171', textAlign: 'center' },
  note: { marginTop: '10px', fontSize: '10px', color: '#666', textAlign: 'center', lineHeight: 1.5 },
  doneBox: {
    marginTop: '16px', padding: '12px', borderRadius: '12px',
    background: 'rgba(212,175,55,0.1)', border: '1px solid rgba(212,175,55,0.35)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
  },
};

export default FamiliarPicker;
