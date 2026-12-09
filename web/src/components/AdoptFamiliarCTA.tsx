/**
 * AdoptFamiliarCTA.tsx —— 报告尾「灵宠认领」CTA（Gate 45-B · E42+ 首战前端线）
 * ═══════════════════════════════════════════════════════════════════════════
 * 军师令（45-B）：报告交付**之后**（解锁完成 / 合盘报告落画布后），在报告尾部
 *   挂载全新独立的「灵宠认领」入口 —— 让付费用户顺势完成灵宠 IP 的领养闭环。
 *
 * 🔴 三条纪律（军师特别批示）：
 *   ① **既有漏斗寸步不动**：付费墙上的 FamiliarPicker（!isUnlocked && showPaywall）保持不变，
 *      本组件是**新增的独立承接位**，不替代、不篡改历史逻辑；
 *   ② **E34 D5 铁律**：只携带基础出生真值（birthDate / birthTime / lat / lon / tz + relationMode），
 *      **严禁**透传报告内容、合盘分数、财富评语等任何业务线专有字段 ——
 *      本组件经 buildFamiliarAdoptPayload() **白名单构造**，即便上游误传也被构造层剔除；
 *   ③ **零机翻**：标题/文案一律回查字典（familiar 域 AdoptTitle / AdoptDesc / AdoptCta / AdoptDone），
 *      关系卡四态仍取 FamiliarPicker 的 RELATION_CARDS（单一真源，禁复制）。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { clampToSlot } from '../lib/reportLayout';
import { ASTRO_TERMS } from '../lib/algos/astroTerms.generated';
import { supabase } from '../lib/supabase';
import { RELATION_CARDS, FAMILIAR_LS_KEY, type FamiliarProfile } from './FamiliarPicker';
// @ts-ignore —— sandboxCheckout.mjs 为纯 JS 逻辑核（形状由 Gate 45-B 闸门守备）
import { buildFamiliarAdoptPayload, isCleanFamiliarAdoptPayload, dictTerm, FAMILIAR_ADOPT_PATH, ADOPT_CTA_TESTID } from '../lib/sandboxCheckout.mjs';
// @ts-ignore —— familiarHome.mjs 为纯 JS 逻辑核（E49 星盘签名真源；E140 线感知校验真源）
import { familiarChartSig, shouldKeepFamiliarRecord } from '../lib/familiarHome.mjs';

const GOLD = '#D4AF37';
/** 🩹 E165.1（主公军令 2026-12-09）：灵宠永久锁——本机锁标记键（匿名/仅本机留存档用；登录账号以服务端账号权益档为唯一真源） */
export const COMPANION_LOCK_LS_KEY = 'ks_e1651_companion_lock';
/** 🩹 E165.1：带路确认落锁请求头（服务端据此把锁三键写入账号权益档，零 DDL；字段真源见 e1651Hotfix.mjs） */
export const COMPANION_LOCK_HEADER = 'X-KS-Companion-Lock';
/** 🩹 E165.1：仅本机留存档 ⇒ 本地锁；登录账号 ⇒ 以服务端回读为准（/api/me companionLocked） */
export function readLocalCompanionLock(store: Storage | null): { role: string } | null {
  try {
    const v = JSON.parse((store && store.getItem(COMPANION_LOCK_LS_KEY)) || 'null');
    return v && typeof v.role === 'string' && v.role ? { role: v.role } : null;
  } catch { return null; }
}

const SAFE_TEXT: React.CSSProperties = {
  overflowWrap: 'anywhere',
  wordBreak: 'break-word',
  minWidth: 0,
};

interface AdoptFamiliarCTAProps {
  birthDate: string;
  birthTime: string;
  lat: number;
  lon: number;
  tz: string;
  lang?: string;
  /** 🏆 E140（主公军令 2026-11-15）: 认领业务线 —— 'romance'（姻缘 /result·d1/t1/c1）
      / 'wealth'（财富报告页·报告盘）。写档落 line 字段＋挂载校验线感知（异线档
      跨线豁免，同线换盘清洗照旧 E49 保真）；缺省 '' ⇒ 旧档全局校验语义。 */
  familiarLine?: string;
  /** 🐾 E52（主公亲令 2026-10-15）: 认领成功后「带路」直达回调 —— 宿主页注入 SPA 路由直跳；
      未注入时兜底 window.location.href='/'（同样是直达，严禁 history.back） */
  onLeadHome?: () => void;
  /** 🔴 E85-④（主公军令 2026-10-24）：认领完成回调 —— 认领成功即绑定触发；
      未注入时默认行为＝清当前测算结果（ks_result/ks_compat_session_unlocked）＋落
      ks_open_familiar_chat 意图标记＋整页导航 / 回星空大首页（React 状态天然全清，
      大灵宠舞台＋今日幸运卡＋聊天舱问候自动呈现）。 */
  onAdopted?: () => void;
}

/* 🐾 E55-3（主公亲令 2026-10-16）: 2.0 进阶定制殿堂入口**战略隐藏** —— CUSTOM_LABEL 与
   两个入口按钮随 E55 撤下（底座 FamiliarCustomPage.tsx 与 $99.99 常量静默保留待 2.0 激活），
   1.0 极致聚焦 $4.99 商业漏斗转化。 */

const AdoptFamiliarCTA: React.FC<AdoptFamiliarCTAProps> = ({ birthDate, birthTime, lat, lon, tz, lang = 'zh', familiarLine = '', onLeadHome, onAdopted }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  const [adopted, setAdopted] = useState<string | null>(null);
  const [adoptedMode, setAdoptedMode] = useState<string>('');
  const [persisted, setPersisted] = useState(false);
  // 🩹 E165.1：灵宠永久锁态（服务端真源优先；本机锁兜底匿名/仅本机档）；locking＝带路落锁请求在途
  const [locked, setLocked] = useState(false);
  const [locking, setLocking] = useState(false);

  // 跨刷新留存（灵宠档案是 localStorage 持久化铁律的**唯一例外**，与 FamiliarPicker 同源键）
  // 🔒 E49（主公亲令 2026-10-14）: 星盘绑定校验 —— 签名与当前盘不一致（或旧档无签名）⇒ 即弃即清，
  //   换生日重新生成报告后严禁串出上一张盘的灵宠。
  // 🏆 E140（主公军令 2026-11-15）: 校验升级线感知 shouldKeepFamiliarRecord ——
  //   异线档跨线豁免（wealth 线认领档不被姻缘盘误杀）；同线换盘清洗照旧。
  useEffect(() => {
    try {
      const raw = localStorage.getItem(FAMILIAR_LS_KEY);
      if (!raw) return;
      const rec = JSON.parse(raw);
      const name = rec && rec.profile && rec.profile.name;
      if (typeof name === 'string' && name) {
        if (!shouldKeepFamiliarRecord(rec, { birthDate, birthTime, lat, lon, tz }, familiarLine)) {
          localStorage.removeItem(FAMILIAR_LS_KEY);
          return;
        }
        setAdopted(name);
        setAdoptedMode(String((rec.profile && rec.profile.relation_mode) || ''));
        setPersisted(!!rec.persisted);
        // 🩹 E165.1：本机锁（仅本机留存档或离线时的即时锁态；登录态随后由 /api/me 服务端真源覆盖）
        const _lk = readLocalCompanionLock(localStorage);
        if (_lk && _lk.role === String((rec.profile && rec.profile.relation_mode) || '')) setLocked(true);
      }
    } catch (_) { /* 隐私模式忽略 */ }
    // 🩹 E165.1：服务端锁态回读（刷新/换设备登录同一邮箱 ⇒ 锁态永久生效；未登录或接口失败 ⇒ 维持本机锁）
    let alive = true;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token || !alive) return;
        const r = await fetch('/api/me', { headers: { Authorization: `Bearer ${session.access_token}` } });
        if (!r.ok || !alive) return;
        const me = await r.json();
        if (!alive || !me || typeof me !== 'object') return;
        if (me.companionLocked === true && typeof me.lockedRole === 'string' && me.lockedRole) {
          setLocked(true);
          setAdopted((cur) => (typeof me.lockedCompanion === 'string' && me.lockedCompanion ? me.lockedCompanion : cur));
          setAdoptedMode(me.lockedRole);
        } else if (me.companionLocked === false && !readLocalCompanionLock(localStorage)) {
          setLocked(false);
        }
      } catch { /* 回读失败 ⇒ 维持本机态 */ }
    })();
    return () => { alive = false; };
  }, [birthDate, birthTime, lat, lon, tz, familiarLine]);

  const term = (key: string) => {
    const t = dictTerm(ASTRO_TERMS, 'familiar', key, lang);
    return t ? clampToSlot(t.label, t.slot || 'labelCard') : '';
  };

  const adopt = async (mode: string) => {
    if (pending) return;
    setPending(mode);
    setErr(false);
    try {
      // 🔴 E34 D5：**白名单构造** —— 只出六键，业务线字段在此被物理剔除
      const payload = buildFamiliarAdoptPayload(
        { birthDate, birthTime, lat, lon, tz },
        mode,
      );
      if (!isCleanFamiliarAdoptPayload(payload)) {
        throw new Error('adopt payload not clean'); // 自检失败 ⇒ 宁可不发（fail-closed）
      }
      let authHeader: Record<string, string> = {};
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) authHeader.Authorization = `Bearer ${session.access_token}`;
      } catch (_) { /* 未配 Supabase ⇒ 匿名领养（后端只算不存） */ }

      const res = await fetch(FAMILIAR_ADOPT_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data || !data.success || !data.profile) throw new Error(String(res.status));
      const profile = data.profile as FamiliarProfile;
      try {
        localStorage.setItem(FAMILIAR_LS_KEY, JSON.stringify({
          profile,
          triad: data.triad || null,
          persisted: !!data.persisted,
          adoptedAt: new Date().toISOString(),
          chartSig: familiarChartSig({ birthDate, birthTime, lat, lon, tz }), // 🔒 E49 按盘隔离
          line: familiarLine, // 🔒 E140 业务线溯源（首页/报告页线感知校验真源）
        }));
      } catch (_) { /* 隐私模式忽略 */ }
      setAdopted(profile.name);
      setAdoptedMode(mode);
      setPersisted(!!data.persisted);
      if (data.companionLocked === true) setLocked(true); // 🩹 E165.1：服务端锁态回填
      setOpen(false);
      // 🔴 E88-④（主公军令 2026-10-26）：认领完成 ⇒ **停留本页**（严禁自动跳转）。
      //    旧病根：认领成功即 onAdopted/整页跳 '/' ⇒ 用户只短暂瞥见「已就位＋带路
      //    按钮」就被劫走，永远点不到带路按钮（首页灵宠亦无从唤醒）。军令两段交互：
      //    ① 选角成功 ⇒ 高亮所选（AdoptDone 态）＋稳固呈现「由TA带路开启互动吧」；
      //    ② 用户亲手点击带路按钮 ⇒ 才落一次性对话舱意图＋清劫持源＋回星空首页。
      //    重新认领视作「切换/唤醒」（见 adopted 态 ↺ 重选入口），废除自动跳走守卫。
      //    宿主 onAdopted 通知保留（宿主自行切换内部态，但不得替用户跳转）。
      if (onAdopted) {
        onAdopted();
      }
    } catch (_) {
      setErr(true);
    } finally {
      setPending(null);
    }
  };

  /**
   * 🩹 E165.1（主公军令 2026-12-09）：带路确认落锁——登录账号 ⇒ 同档案重发认领请求并携带落锁请求头，服务端写入
   * 账号权益档三键（E1651_LOCK_FIELDS，零 DDL；字段真源见 e1651Hotfix.mjs）；仅本机留存档（未登录）⇒ 写本机锁。
   * 任一环节失败都不阻断带路导航（下次带路点击幂等重试）；沙盒「重置全部沙盒测试态」清服务端锁与本机锁。
   */
  const lockThenLead = async (): Promise<void> => {
    if (locking) return;
    setLocking(true);
    try {
      const payload = buildFamiliarAdoptPayload({ birthDate, birthTime, lat, lon, tz }, adoptedMode || 'girlfriend');
      let authHeader: Record<string, string> = {};
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) authHeader.Authorization = `Bearer ${session.access_token}`;
      } catch (_) { /* 未登录 ⇒ 仅本机锁 */ }
      if (authHeader.Authorization && isCleanFamiliarAdoptPayload(payload)) {
        try {
          const ac: AbortSignal | undefined = typeof AbortSignal !== 'undefined' && typeof (AbortSignal as unknown as { timeout?: unknown }).timeout === 'function'
            ? AbortSignal.timeout(8000) : undefined;
          const res = await fetch(FAMILIAR_ADOPT_PATH, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...authHeader, [COMPANION_LOCK_HEADER]: '1' },
            body: JSON.stringify(payload),
            ...(ac ? { signal: ac } : {}),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data && data.companionLocked === true && data.profile) {
            // 锁定成功 ⇒ 档案以服务端回执为准（同角色幂等；名称随盘校准）
            try {
              const prev = JSON.parse(localStorage.getItem(FAMILIAR_LS_KEY) || 'null');
              localStorage.setItem(FAMILIAR_LS_KEY, JSON.stringify({
                profile: data.profile as FamiliarProfile, triad: data.triad || (prev && prev.triad) || null,
                persisted: true, adoptedAt: new Date().toISOString(),
                chartSig: familiarChartSig({ birthDate, birthTime, lat, lon, tz }), line: familiarLine,
              }));
            } catch (_) { /* 隐私模式忽略 */ }
          }
        } catch (_) { /* 落锁网络失败 ⇒ 本机锁兜底，不阻断带路 */ }
      }
      try { localStorage.setItem(COMPANION_LOCK_LS_KEY, JSON.stringify({ role: adoptedMode || 'girlfriend', at: new Date().toISOString() })); } catch (_) { /* 隐私模式忽略 */ }
      setLocked(true);
    } finally {
      setLocking(false);
    }
  };

  return (
    <div
      data-testid={ADOPT_CTA_TESTID}
      data-adopted={adopted ? '1' : '0'}
      className="ks-adopt-card"
      style={{
        marginTop: '14px', padding: '14px 14px 12px', borderRadius: '14px',
        background: 'linear-gradient(160deg, rgba(212,175,55,0.10), rgba(129,216,208,0.05))',
        border: '1px solid rgba(212,175,55,0.30)',
        minWidth: 0, ...SAFE_TEXT,
      }}
    >
      {adopted ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', minWidth: 0 }}>
          <span style={{ fontSize: '16px' }} aria-hidden="true">🐾</span>
          <span style={{ fontSize: '13px', fontWeight: 700, color: GOLD, ...SAFE_TEXT }}>
            {term('AdoptDone')} · {clampToSlot(adopted, 'chip')}
          </span>
          {!persisted && (
            <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.42)', ...SAFE_TEXT }}>
              ({lang === 'zh' ? '本机留存' : lang === 'en' ? 'local only' : lang === 'es' ? 'solo local' : lang === 'fr' ? 'local seul' : lang === 'th' ? 'เก็บในเครื่อง' : 'chỉ cục bộ'})
            </span>
          )}
          {/* 🐾 E88-④（主公军令 2026-10-26）：重新认领＝「切换/唤醒」——废除已有灵宠
              自动跳走守卫的同族补丁：已认领态提供 ↺ 重选入口，重选即覆盖旧档（服务端
              familiar_adopt 原生支持换绑，localStorage 同键覆盖写）。内联六语（零 i18n
              基准扰动，与上方 local-only 同模式）。 */}
          {/* 🩹 E165.1（主公军令 2026-12-09）：灵宠确认带路后永久锁死——已锁 ⇒ ↺ 重新选择入口整体不渲染（节点数 0），
              与账号级永久锁语种同权重；仅 PAYMENT_MODE=sandbox 的「重置全部沙盒测试态」可清锁。 */}
          {!locked && (
          <button
            type="button"
            data-testid="adopt-reselect"
            onClick={() => { setAdopted(null); setAdoptedMode(''); setPersisted(false); setOpen(true); }}
            style={{
              padding: '6px 12px', borderRadius: '8px', cursor: 'pointer',
              border: '1px solid rgba(255,255,255,0.22)',
              background: 'rgba(255,255,255,0.06)',
              color: 'rgba(255,255,255,0.72)', fontSize: '10.5px', fontWeight: 600,
              whiteSpace: 'nowrap', ...SAFE_TEXT,
            }}
          >
            ↺ {lang === 'zh' ? '重新选择' : lang === 'en' ? 'Switch companion' : lang === 'es' ? 'Cambiar' : lang === 'fr' ? 'Changer' : lang === 'th' ? 'เปลี่ยนใหม่' : 'Đổi lại'}
          </button>
          )}
          {locked && (
            <span data-testid="adopt-locked" style={{ fontSize: '10.5px', fontWeight: 600, color: 'rgba(240,208,96,0.82)', whiteSpace: 'nowrap', ...SAFE_TEXT }}>
              {lang === 'zh' ? '已永久认领' : lang === 'en' ? 'Companion locked' : lang === 'es' ? 'Compañero fijado' : lang === 'fr' ? 'Compagnon lié' : lang === 'th' ? 'ผูกพันถาวรแล้ว' : 'Đã gắn bó'}
            </span>
          )}
          {/* 🐾 E55-3: 2.0 定制殿堂入口已战略隐藏（原 E54-4 位置，待 2.0 激活） */}
          {/* 🐾 E52（主公亲令 2026-10-15）: 右侧高亮方框「带路」按钮 —— 点击**单页路由直跳首页**，
              严禁 history.back 多次返回；文案性别化（她/他 按 relation_mode 白名单二分） */}
          <button
            type="button"
            data-testid="adopt-lead-home"
            data-locked={locked ? '1' : '0'}
            disabled={locking}
            onClick={async () => {
              // 🩹 E165.1（主公军令 2026-12-09）：用户亲手点击「由TA带路开始互动吧」⇒ 永久锁死当前灵宠与陪伴角色
              //   （服务端把锁三键写入账号权益档后才导航；已锁 ⇒ 幂等直跳）。
              await lockThenLead();
              //   唯一带路口。E76 承诺「开始互动」——落一次性 sessionStorage 意图标记，
              //   首页 FamiliarHomeCard 挂载时消费即删并自动唤醒对话舱（E66 抽屉舱）；
              //   try/catch 兜底 iOS 无痕模式抛错（不阻断跳转）。
              // 🔴 E88-④（主公军令 2026-10-26）两段交互第二段：用户**亲手点击**才
              //    落意图标记＋清当前测算结果（ks_result 双仓 / ks_compat_session_unlocked）
              //    ＋清陈年回跳劫持源（ks_oauth_back_url / ks_pending_checkout_plan，
              //    E87-④ 沿袭）＋回星空首页——一气呵成。
              try {
                sessionStorage.setItem('ks_open_familiar_chat', '1');
                localStorage.removeItem('ks_result');
                sessionStorage.removeItem('ks_result');
                sessionStorage.removeItem('ks_compat_session_unlocked');
                localStorage.removeItem('ks_oauth_back_url');
                localStorage.removeItem('ks_pending_checkout_plan');
              } catch (_) { /* iOS 无痕兜底（不阻断跳转） */ }
              if (onLeadHome) onLeadHome(); else { try { window.location.href = '/'; } catch (_) {} }
            }}
            style={{
              padding: '8px 14px', borderRadius: '9px',
              border: '1px solid rgba(240,208,96,0.85)',
              background: 'linear-gradient(135deg, #D4AF37 0%, #F0D060 100%)',
              color: '#0D0D1A', fontSize: '11.5px', fontWeight: 800, cursor: 'pointer',
              whiteSpace: 'nowrap', boxShadow: '0 2px 10px rgba(212,175,55,0.35)',
            }}
          >
            {(adoptedMode === 'buddy' || adoptedMode === 'boyfriend')
              ? t('familiar.leadHomeHe')
              : t('familiar.leadHomeShe')}
            {' '}→
          </button>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px', minWidth: 0 }}>
            <span style={{ fontSize: '16px' }} aria-hidden="true">🐾</span>
            <span style={{ fontSize: '14px', fontWeight: 800, color: GOLD, ...SAFE_TEXT }}>{term('AdoptTitle')}</span>
          </div>
          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', lineHeight: 1.55, marginBottom: '10px', ...SAFE_TEXT }}>
            {term('AdoptDesc')}
          </div>

          {!open ? (
            <button
              onClick={() => setOpen(true)}
              style={{
                padding: '9px 18px', borderRadius: '10px', border: 'none',
                background: 'linear-gradient(135deg, #D4AF37 0%, #F0D060 100%)',
                color: '#0D0D1A', fontSize: '12px', fontWeight: 800, cursor: 'pointer',
                letterSpacing: '0.3px', ...SAFE_TEXT,
              }}
            >
              {term('AdoptCta')} →
            </button>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', minWidth: 0 }}>
              {RELATION_CARDS.map((card) => (
                <button
                  key={card.mode}
                  onClick={() => adopt(card.mode)}
                  disabled={!!pending}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px',
                    padding: '9px 6px', borderRadius: '10px', border: `1px solid ${card.accent}`,
                    background: `linear-gradient(135deg, ${card.accent}22, ${card.accent2}14)`,
                    cursor: pending ? 'not-allowed' : 'pointer',
                    opacity: pending && pending !== card.mode ? 0.45 : 1,
                    ...SAFE_TEXT,
                  }}
                >
                  <span style={{ fontSize: '11px', fontWeight: 700, color: card.accent, ...SAFE_TEXT }}>
                    {/* 🛠️ 主公令 2026-10-12：关系卡标签走 i18n（与 FamiliarPicker 同源 zh.json familiar.*），
                        禁再渲染英文原始键（girlfriend/bestie/…） */}
                    {pending === card.mode ? '⏳' : t(`familiar.${card.mode}`)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {err && (
            <div style={{ marginTop: '8px', fontSize: '11px', color: '#FF8A80', ...SAFE_TEXT }}>
              ⚠️ {lang === 'zh' ? '认领失败，请重试' : lang === 'en' ? 'Adoption failed, please retry' : lang === 'es' ? 'Adopción fallida, reintenta' : lang === 'fr' ? 'Adoption échouée, réessayez' : lang === 'th' ? 'รับเลี้ยงไม่สำเร็จ ลองใหม่' : 'Nhận nuôi thất bại, thử lại'}
            </div>
          )}

          {/* 🐾 E55-3: 未认领态 2.0 定制殿堂入口同已战略隐藏（原 E54-4 位置） */}
        </>
      )}
    </div>
  );
};

export default AdoptFamiliarCTA;
