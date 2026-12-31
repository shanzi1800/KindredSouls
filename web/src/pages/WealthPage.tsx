import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { normalizeLang } from '../lib/algos/i18n';
import { CitySearchInput } from '../components/CitySearchInput';
import { TimeInput } from '../components/TimeInput';
import { slotNext } from '../components/TimeInput';
import type { CityRecord } from '../hooks/useCitySearch';
// ⚖️ E127-LEGAL-ROUTING-MODAL（主公军令 2026-11-08）：表单原位法律条款弹窗——
//    财富模块同款接线（单人星盘表单；关闭后个人生日数据 100% 留存、零串流姻缘流程）。
import LegalTermsModal from '../components/legal/LegalTermsModal';
import BirthPrivacyNote from '../components/BirthPrivacyNote';
// 🌌 E172（主公军令 2026-12-23）：桌面端专属静音氛围背景（移动端不挂载；见 AmbientBackdrop）
import { useIsDesktopViewport } from '../hooks/useIsDesktopViewport';
import { useAmbientActivation } from '../lib/ambientActive';
// 🛡️ E199（主公军令 2026-12-31）：财富密码对齐方案 A —— 隐性本命核验温柔提醒六语词典（与缘分侧 E195-A / E198 同源单源）
// @ts-ignore —— 纯 JS 六语字典单源（类型面 e195AnchorCopy.d.mts）
import { e195AnchorText } from '../lib/e195AnchorCopy.mjs';

interface WealthPageProps {
  onNavigate: (path: string) => void;
  // 🛡️ E199（主公军令 2026-12-31）：复用 E197 / E198 真实账号锚定态——仅「月通 / VIP 且已有本命日期」时由 App 下发 anchor，
  //   其余（游客 / 单次解锁 / 未锚定会员）恒为 null ⇒ 默认空白、自由填写；anchorRequired 标记须做隐性核验的会员身份。
  anchor?: { birthDate: string; birthTime?: string | null } | null;
  anchorRequired?: boolean;
}

// ── Date Input (中文 YYYY/MM/DD，其它语种 DD/MM/YYYY，从左向右自动跳栏，独立修改) ──
// ── 全局 keyframes：错误抖动动画（与合婚密码一致） ──
const inputShakeKeyframes = `
@keyframes inputShake {
  0%, 100% { transform: translateX(0); }
  15% { transform: translateX(-8px); }
  30% { transform: translateX(7px); }
  45% { transform: translateX(-6px); }
  60% { transform: translateX(4px); }
  75% { transform: translateX(-2px); }
}
`;

const DateInput: React.FC<{
  value: string;
  onChange: (v: string) => void;
  hasError?: boolean;
  shakeSeed?: number;  // 变化时重新触发抖动
}> = ({ value, onChange, hasError = false, shakeSeed = 0 }) => {
  const { i18n } = useTranslation();
  const isZh = (i18n.language || '').startsWith('zh') || (i18n.language || '').includes('Chinese');

  // 中文：年/月/日；其它语种：日/月/年（国际通用）
  const partDefs = isZh
    ? [{ key: 0, max: 4, ph: 'YYYY' }, { key: 1, max: 2, ph: 'MM' }, { key: 2, max: 2, ph: 'DD' }]
    : [{ key: 2, max: 2, ph: 'DD' }, { key: 1, max: 2, ph: 'MM' }, { key: 0, max: 4, ph: 'YYYY' }];

  // 始终用 YYYY-MM-DD 三段，不吞空位（修复之前 replace 把前导空位丢掉的 bug）
  const getParts = (): [string, string, string] => {
    const s = (value || '').split('-');
    return [s[0] || '', s[1] || '', s[2] || ''];
  };

  const refs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];
  // 🛠️ 45-B8：捕获本次实际按下的数字键（真机/点击中点时光标可能落在字符中间）
  const typed = useRef('');

  const handleChange = (pi: number, raw: string) => {
    const p = getParts();
    const key = partDefs[pi].key;
    // 🛠️ 45-B8：绝不吞键 —— 满格续打即整格重写（原 maxLength + slice(0,N) 会静默吃掉按键）
    p[key] = slotNext(p[key] || '', raw, partDefs[pi].max, typed.current);
    typed.current = '';
    onChange(p.join('-'));  // 保持三段结构，parent 拿到完整的 YYYY-MM-DD
    if (p[key].length === partDefs[pi].max && pi < partDefs.length - 1) {
      refs[pi + 1].current?.focus();
    }
  };

  // Backspace 智能跳到上一位（同时捕获本次按下的数字键）
  const handleKeyDown = (pi: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    typed.current = /^[0-9]$/.test(e.key) ? e.key : '';
    if (e.key === 'Backspace') {
      const p = getParts();
      if (!p[partDefs[pi].key] && pi > 0) {
        e.preventDefault();
        const newP: [string, string, string] = [p[0], p[1], p[2]];
        newP[partDefs[pi - 1].key] = '';
        onChange(newP.join('-'));
        refs[pi - 1].current?.focus();
      }
    }
  };

  const parts = getParts();

  return (
    <div key={`shake-${shakeSeed}`} style={{
      display: 'flex', alignItems: 'center', gap: '3px',
      width: '100%', padding: '11px 14px',
      background: 'rgba(255,255,255,0.08)',
      border: `1.5px solid ${hasError ? '#E05C5C' : 'rgba(212,175,55,0.3)'}`,
      borderRadius: '10px',
      animation: shakeSeed > 0 ? 'inputShake 0.4s ease-in-out' : 'none',
      transformOrigin: 'center',
    }}>
        {partDefs.map((def, pi) => (
          <React.Fragment key={def.key}>
            {pi > 0 && <span style={{ color: '#8B8778', fontSize: '14px' }}>/</span>}
            <input
              ref={refs[pi]}
              style={{ flex: 1, border: 'none', background: 'transparent', color: '#D4AF37', fontSize: '14px', textAlign: 'center', outline: 'none', minWidth: 0 }}
              type="text" inputMode="numeric" autoComplete="off" pattern="[0-9]*" placeholder={def.ph}
              value={parts[def.key]}
              onChange={e => handleChange(pi, e.target.value)}
              onKeyDown={e => handleKeyDown(pi, e)}
              onFocus={e => { const el = e.currentTarget; setTimeout(() => { try { el.setSelectionRange(el.value.length, el.value.length); } catch { /* 忽略 */ } }, 0); }}
            />
          </React.Fragment>
        ))}
      </div>
  );
};

// ── Time Input 已抽为共享组件（wealth / compatibility 双线复用）──
//   见 web/src/components/TimeInput.tsx（逐字搬迁，零行为变更）

// ── Validation ──
const validateDate = (val: string, t: (key: string) => string): string => {
  if (!val) return t('common.errorIncomplete');
  const parts = val.split('-');
  if (parts.length !== 3 || parts.some(p => !p)) return t('common.errorFormat');
  const [y, m, d] = parts.map(Number);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return t('common.errorFormat');
  if (y < 1900) return t('common.errorTooOld');
  const dateObj = new Date(y, m - 1, d);
  if (dateObj.getFullYear() !== y || dateObj.getMonth() !== m - 1 || dateObj.getDate() !== d) return t('common.errorInvalidDate');
  const now = new Date(); now.setHours(0, 0, 0, 0);
  if (dateObj > now) return t('common.errorFutureDate');
  return '';
};

// ── Component ──
const WealthPage: React.FC<WealthPageProps> = ({ onNavigate, anchor = null, anchorRequired = false }) => {
  const { t, i18n } = useTranslation();
  const [birthDate, setBirthDate] = useState('');
  const [dateError, setDateError] = useState('');
  const [shakeSeed, setShakeSeed] = useState(0);  // 每次错误自增1，强制重新动画
  const [birthTime, setBirthTime] = useState('12:00');
  const [birthCity, setBirthCity] = useState<CityRecord | null>(null);
  // ⚖️ E127：法律条款原位弹窗状态（替代旧 `window.location.href` 整页跳转——
  //    旧病灶：清空个人生日数据＋跨模块串流风险）。
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);
  // 🌌 E172（主公军令 2026-12-23）：桌面端判据（≥768px）——驱动静音氛围背景与暗色毛玻璃卡片；
  //    移动端恒 false ⇒ AmbientBackdrop 不挂载、卡片样式与内容层层级与改动前逐字一致（零侵入红线）。
  const isDesktopViewport = useIsDesktopViewport();
  // 🌌 E172.2：财富密码输入页登记桌面端氛围背景（背景统一挂载在 App 根层，与 /wealth/report 加载过渡态共用同一实例）。
  useAmbientActivation(true);
  const openLegal = (doc: 'terms' | 'privacy') => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setLegalModal(doc);
  };

  // 从 URL 读回（替代 sessionStorage）
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromReport = params.get('from') === 'report';
    if (fromReport) {
      const b = params.get('birth'); if (b) { setBirthDate(b); e199FromReportRef.current = true; } // 🛡️ E199：报告页返回现场优先，不做静默预填
      const tp = params.get('birthTime'); if (tp) setBirthTime(tp);
      const k = params.get('birthCity'); const tz = params.get('birthTz');
      const lat = params.get('birthLat'); const lon = params.get('birthLon');
      if (k && tz && lat && lon) {
        setBirthCity({ key: k, tz, lat: parseFloat(lat), lon: parseFloat(lon), search: [k] });
      }
    }
  }, []);

  // 🛡️ E199（主公军令 2026-12-31）：财富输入页静默预填 × 隐性本命核验（与 E198 缘分密码方案 A 彻底对齐）
  //   零监控感铁律：无 readOnly 锁 / 无灰框锁定态 / 无「已锚定」警语 / 无确认弹窗；输入框与普通输入框 100% 一致、完全可编辑。
  //   预填一次性：同一账号同一锚定日期仅应用一次 ⇒ 重渲染 / 切换 6 种语言绝不覆盖用户手动输入；
  //   退出登录 / 切换账号（本人日期归空）⇒ 仅当输入框仍是本役预填值时清空，并重置应用标记（用户手改值不被动）。
  const [anchorReminder, setAnchorReminder] = useState('');
  const e199AppliedRef = useRef<string | null>(null);
  const e199FromReportRef = useRef(false);
  const e199DateWrapRef = useRef<HTMLDivElement>(null);
  const anchorBd = anchorRequired && anchor && anchor.birthDate ? String(anchor.birthDate).slice(0, 10) : '';
  useEffect(() => {
    if (!anchorBd) {
      if (e199AppliedRef.current && birthDate === e199AppliedRef.current) { setBirthDate(''); setAnchorReminder(''); }
      e199AppliedRef.current = null;
      return;
    }
    if (e199AppliedRef.current === anchorBd) return;
    e199AppliedRef.current = anchorBd;
    if (!e199FromReportRef.current) {
      setBirthDate(anchorBd);
      if (anchor && anchor.birthTime) setBirthTime(anchor.birthTime);
    }
  }, [anchorBd]);

  const lang = (i18n.language || 'en').split('-')[0] as 'zh' | 'en' | 'es' | 'fr' | 'th' | 'vi';
  const triggerShake = () => setShakeSeed(s => s + 1);

  const handleSubmit = () => {
    setDateError('');
    if (!birthDate) { triggerShake(); return; }
    const err = validateDate(birthDate, t);
    if (err) { setDateError(err); triggerShake(); return; }
    // 🛡️ E199：隐性本命核验——已锚定月通 / VIP 填写的生日 ≠ 本人锚定日期 ⇒ 当场拦截（不闪加载页、不发任何请求），
    //   在提交按钮正上方展示六语温柔提醒，平滑滚回生日栏并轻抖；等于本人日期 / 未锚定会员 / 单次 / 游客 ⇒ 零打扰放行。
    if (anchorBd && birthDate !== anchorBd) {
      setAnchorReminder(e195AnchorText('wealthAnchorGentleReminder', normalizeLang(i18n.language || 'en')));
      triggerShake();
      try { e199DateWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch { /* noop */ }
      return;
    }
    setAnchorReminder('');

    const lang = normalizeLang(i18n.language || 'en');
    const params: Record<string, string> = { birth: birthDate, lang };
    // 2026-08-26 军师补刀：只要选了 birthTime，就把 lat/lon/tz 带上。
    //   - 有城市 → 用城市精确坐标（上升星座精准）
    //   - 没城市 → 用时区默认坐标（太阳星座精准，上升兜底 Bangkok）
    if (birthTime) {
      params.birthTime = birthTime;
      if (birthCity) {
        params.birthCity = birthCity.key;
        params.birthTz = birthCity.tz;
        params.birthLat = String(birthCity.lat);
        params.birthLon = String(birthCity.lon);
        // 🔴 P0 修复（UI 实兵演习 2026-10-12 实锤）：报告页 deriveWealthBirthParams / mount
        //   坐标门控 / 灵宠 CTA hasExplicitBirthCoords **只认 lat/lon/tz**，
        //   旧参数名错位 ⇒ 用户所选城市坐标被静默丢弃 ⇒ 本命盘全程按 Bangkok 默认盘计算
        //   （精度承诺「+40%」实际为零）。此处补发标准名；birth* 旧名保留向后兼容。
        //   ⚠️ E34 D5：下方 else 分支（未选城）**绝不**补发 lat/lon —— 禁以默认盘冒充真实出生地。
        params.lat = String(birthCity.lat);
        params.lon = String(birthCity.lon);
        params.tz = birthCity.tz;
      } else {
        // 兜底：没选城市时用 Asia/Bangkok 默认坐标，WealthReportPage 的 useState 默认值已对齐
        params.birthTz = 'Asia/Bangkok';
        params.birthLat = '13.75';
        params.birthLon = '100.5';
      }
    }
    const urlFreeAccess = new URLSearchParams(window.location.search).get('free_access');
    if (urlFreeAccess === '1') params.free_access = '1';
    onNavigate(`/wealth/report?${new URLSearchParams(params).toString()}`);
  };


  const LABEL_TIME = { zh: '出生时间（可选）', en: 'Birth Time (optional)', es: 'Hora de nacimiento (opcional)', fr: 'Heure de naissance (optionnel)', th: 'เวลาเกิด (เลือกได้)', vi: 'Giờ sinh (tùy chọn)' }[lang] || 'Birth Time (optional)';
  const LABEL_CITY = { zh: '出生城市（可选）', en: 'Birth City (optional)', es: 'Ciudad de nacimiento (opcional)', fr: 'Ville de naissance (optionnel)', th: 'เมืองเกิด (เลือกได้)', vi: 'Thành phố sinh (tùy chọn)' }[lang] || 'Birth City (optional)';

  return (
    // 🔴 E168（主公军令 2026-12-13）：手机端表单居中修正。旧病灶：本层是 .app（display:flex;
    //    justify-content:center）的 flex 子项，按内容适配宽度（fit-content）⇒ 内层 width:100% 对着
    //    自适应宽度的父级解析，恒取 maxWidth 420px ⇒ 390 手机两侧各溢出 22.5px、页面可横向滚动（实测
    //    375 可视宽下卡宽 420 / scrollWidth 414）。改为 w-full max-w-md mx-auto px-4 box-border 同构：
    //    width:100% 对 .app 内容盒解析，border-box 把 16px 内距算进宽度 ⇒ 任意视口左右边距恒 16px 对称。
    <div
      className="ks-foreground"
      data-testid="e168-wealth-form-shell"
      style={{
      width: '100%', maxWidth: '448px', minWidth: 0, margin: '0 auto', boxSizing: 'border-box',
      minHeight: '100vh',
      background: 'linear-gradient(180deg, #080810 0%, #0D0D1A 100%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '56px 16px 60px', position: 'relative',
    }}>
      <style>{inputShakeKeyframes}</style>
      <div className="ks-static-stars-hidden" style={{ position: 'fixed', inset: 0, background: 'radial-gradient(1.5px 1.5px at 20% 30%, rgba(212,175,55,0.3) 50%, transparent 50%), radial-gradient(1.5px 1.5px at 80% 70%, rgba(129,216,208,0.3) 50%, transparent 50%), radial-gradient(1px 1px at 50% 50%, rgba(255,255,255,0.2) 50%, transparent 50%), #080810', pointerEvents: 'none', zIndex: 0 }} />
      {/* 🌌 E172 / E172.2：静音氛围背景自 E172.2 起统一挂载在 App 根层（本页仅登记）。
          🌌 E172.3 层级铁律：壳层自身显式 z-index: 10（.ks-foreground），静态星空兜底层隐藏（.ks-static-stars-hidden）。
          🌌 E172.5：解除视口门控 —— 移动端同样登记并挂前景 / 作用域类，全端共用根层同一实例。 */}

      <div
        className="ks-ambient-scope"
        data-testid="e172-wealth-form-content"
        style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '420px' }}>

        <button onClick={() => onNavigate('/?showMode=true')} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px', padding: '6px 12px', color: '#8B8778', fontSize: '12px', cursor: 'pointer', marginBottom: '16px' }}>
          ← {t('input.back') || (lang === 'zh' ? '返回' : 'Back')}
        </button>

        <h1 style={{ fontSize: '26px', fontWeight: 800, color: '#D4AF37', marginBottom: '8px', textAlign: 'center', textShadow: '0 2px 20px rgba(212,175,55,0.4)' }}>
          💰 {t('wealthInput.title')}
        </h1>
        <p style={{ fontSize: '14px', color: '#81D8D0', fontWeight: 600, marginBottom: '32px', textAlign: 'center' }}>
          {t('wealthInput.subtitle')}
        </p>

        <div key={`form-shake-${shakeSeed}`} className="ks-e172-glass-card" data-testid="e172-wealth-glass-card" style={{
          // 🌌 E172 / E172.1：桌面端暗色磨砂玻璃 rgba(14,13,24,.76) + 1px 白 9% 描边（blur 14px）；
          // 🌌 E172.5：移动端同款暗色磨砂玻璃 rgba(14,13,24,.72) + 白 9% 描边（blur 12px，见 App.css）；日期报错态保留红描边提示
          background: isDesktopViewport ? 'rgba(14, 13, 24, 0.76)' : 'rgba(14, 13, 24, 0.72)',
          border: `1px solid ${dateError ? 'rgba(224,92,92,0.4)' : 'rgba(255,255,255,0.09)'}`,
          borderRadius: '16px',
          padding: '24px 20px',
          marginBottom: '16px',
          animation: shakeSeed > 0 ? 'inputShake 0.4s ease-in-out' : 'none',
        }}>

          {/* 出生城市 - 第1行 */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#D4AF37', fontWeight: 600, marginBottom: '8px' }}>
              {LABEL_CITY}
            </label>
            <CitySearchInput
              value={birthCity?.key || ''}
              tz={birthCity?.tz || 'Asia/Shanghai'}
              lat={birthCity?.lat || 31.23}
              lon={birthCity?.lon || 121.47}
              onSelect={(city) => setBirthCity(city)}
              lang={lang}
            />
          </div>

          {/* 出生时间 - 第2行 */}
          <div style={{ marginTop: '8px' }}>
            <label style={{ display: 'block', fontSize: '12px', color: '#D4AF37', fontWeight: 600, marginBottom: '8px' }}>
              {LABEL_TIME}
            </label>
            <TimeInput value={birthTime} onChange={setBirthTime} />
          </div>

          {/* 出生日期 - 第3行（中文 YYYY/MM/DD，其他 DD/MM/YYYY） */}
          <div ref={e199DateWrapRef} style={{ marginTop: '8px' }}>
            <label style={{ display: 'block', fontSize: '12px', color: '#D4AF37', fontWeight: 600, marginBottom: '8px' }}>
              {t('wealthInput.birthdayLabel')}
            </label>
            {/* 🛡️ E199：静默预填后仍为普通可编辑输入框；修改日期即自动清除温柔提醒 */}
            <DateInput value={birthDate} onChange={(v) => { setBirthDate(v); if (anchorReminder) setAnchorReminder(''); }} hasError={!!dateError} shakeSeed={shakeSeed} />
            {dateError && <p data-testid="e199-date-error" style={{ color: '#E05C5C', fontSize: '12px', marginTop: '6px', overflowWrap: 'anywhere' }}>{dateError}</p>}
          </div>

          {/* 🔮 金牌提示：40%精度诱饵 — 字号与底部提示一致（11px 正常体） */}
          <div style={{
            marginTop: '16px',
            padding: '14px 16px',
            background: 'linear-gradient(135deg, rgba(212,175,55,0.18) 0%, rgba(212,175,55,0.10) 100%)',
            border: '1px solid rgba(212,175,55,0.4)',
            borderRadius: '12px',
            fontSize: '11px',
            color: '#F0D060',
            fontWeight: 400,
            lineHeight: 1.6,
            boxShadow: '0 2px 8px rgba(212,175,55,0.15)',
            textShadow: '0 1px 2px rgba(0,0,0,0.4)',
          }}>
            <span style={{ marginRight: '6px' }}>🔮</span>
            {t('wealthInput.birthTip')}
          </div>

          {/* 🆕 E151-刀三（军令 2026-11-24）：数据最小化信任护栏——隐私承诺小字＋一键清除（两击确认） */}
          <BirthPrivacyNote />

          {/* 🛡️ E199：隐性本命核验温柔提醒（提交按钮正上方；香槟金软提示，非红色报错；anywhere 防长语溢出） */}
          {anchorReminder && (
            <p className="ks-e199-anchor-reminder" role="alert" data-testid="e199-anchor-reminder" lang={lang} style={{ overflowWrap: 'anywhere' }}>{anchorReminder}</p>
          )}

          <button
            onClick={handleSubmit}
            style={{
              width: '100%', padding: '14px 24px', borderRadius: '12px', border: 'none',
              background: 'linear-gradient(135deg, #D4AF37 0%, #F0D060 50%, #D4AF37 100%)',
              color: '#1a1a2e', fontSize: '15px', fontWeight: 800, cursor: 'pointer',
              marginTop: '20px', boxShadow: '0 4px 20px rgba(212,175,55,0.35)',
            }}
          >
            {t('wealthInput.startBtn')}
          </button>
        </div>

        <div style={{ background: 'rgba(129,216,208,0.08)', border: '1px solid rgba(129,216,208,0.2)', borderRadius: '12px', padding: '16px', fontSize: '12px', color: '#81D8D0', lineHeight: 1.6 }}>
          💡 {t('wealthInput.unlockTip')}
        </div>

        <p style={{ fontSize: '11px', color: '#FFFFFF', textAlign: 'center', marginTop: '16px', lineHeight: 1.5 }}>
          {i18n.language?.startsWith('zh') ? <>点击&ldquo;{t('wealthInput.startBtn')}&rdquo;即表示你同意<a href="/terms-of-service" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('terms')}>服务条款</a>和<a href="/privacy-policy" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('privacy')}>隐私政策</a>。</> : null}
          {i18n.language?.startsWith('es') ? <>Al hacer clic en &ldquo;{t('wealthInput.startBtn')}&rdquo;, aceptas nuestros <a href="/terms-of-service" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('terms')}>Términos de Servicio</a> y <a href="/privacy-policy" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('privacy')}>Política de Privacidad</a>.</> : null}
          {i18n.language?.startsWith('fr') ? <>En cliquant sur &ldquo;{t('wealthInput.startBtn')}&rdquo;, vous acceptez nos <a href="/terms-of-service" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('terms')}>Conditions d'Utilisation</a> et <a href="/privacy-policy" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('privacy')}>Politique de Confidentialité</a>.</> : null}
          {i18n.language?.startsWith('th') ? <>การคลิก &ldquo;{t('wealthInput.startBtn')}&rdquo; แสดงว่าคุณยอมรับ<a href="/terms-of-service" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('terms')}>ข้อกำหนดในการให้บริการ</a>และ<a href="/privacy-policy" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('privacy')}>นโยบายความเป็นส่วนตัว</a>ของเรา</> : null}
          {i18n.language?.startsWith('vi') ? <>Bằng cách nhấp vào &ldquo;{t('wealthInput.startBtn')}&rdquo;, bạn đồng ý với <a href="/terms-of-service" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('terms')}>Điều Khoản Dịch Vụ</a> và <a href="/privacy-policy" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('privacy')}>Chính Sách Bảo Mật</a>.</> : null}
          {!i18n.language?.startsWith('zh') && !i18n.language?.startsWith('es') && !i18n.language?.startsWith('fr') && !i18n.language?.startsWith('th') && !i18n.language?.startsWith('vi') ? <>By clicking &ldquo;{t('wealthInput.startBtn')}&rdquo;, you agree to our <a href="/terms-of-service" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('terms')}>Terms of Service</a> and <a href="/privacy-policy" style={{color:'#FFFFFF',textDecoration:'underline'}} onClick={openLegal('privacy')}>Privacy Policy</a>.</> : null}
        </p>
        {/* 🛡️ E199：底部安全区留白（iOS Safari 悬浮栏不裁切页面最底部；复用 E197 安全区样式） */}
        <div className="ks-e197-safe-bottom" aria-hidden="true" />
        {/* ⚖️ E127：法律条款原位弹窗（含「非金融建议免责」章节；关闭后个人生日 100% 留存）。 */}
        {legalModal && <LegalTermsModal type={legalModal} lang={lang} onClose={() => setLegalModal(null)} />}
      </div>
    </div>
  );
};

export default WealthPage;
