/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 🏆 E124-LIFESTYLE-MUSE 刀四（主公军令 2026-11-05）：生活方式卡插槽消费端
 * ═══════════════════════════════════════════════════════════════════════════
 * 军令三件（本文件＝微缩插槽＋全屏预览弹层——E121 AmuletScribeSlot 同构）：
 *   · LifestyleMuseSlotCard：360px 暗金胶囊微缩卡（style ⇒ 三色盘小徽章/
 *     roadtrip ⇒ 吉方罗盘徽章＋卡片标题＋CTA 金按钮）；
 *   · LifestylePreviewModal：点击呼出 1080×1748 黄金比例高清 Canvas 预览
 *     （renderLifestyleToCanvas 引擎⇒PNG dataURL 居中展示），桌面 [保存高清
 *     卡片] a[download]（军令文件名 KindredSouls-Style/Roadtrip-YYYYMMDD.png）
 *     ＋手机原生长按保存；
 * 🔴 军规红线：零 i18n 新键（LIFESTYLE_SLOT_UI 自容六语字典——军令 7 键
 *   对照表逐字录入；全站 123 基准不动）；fail-closed——非 style/roadtrip
 *   白名单 type 一律不渲染；零 CSS 文件改动（inline style）。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import React, { useEffect, useState } from 'react';
import { getLifestyleTemplate, LIFESTYLE_FILENAME, ROADTRIP_ROUTE_UI } from '../../lib/lifestyleMuseData.mjs';
// @ts-ignore —— geoLocaleResolver.mjs 纯 JS 逻辑核（形状由 E126 闸门守备）
import { resolveBrowserGeoZone } from '../../lib/geoLocaleResolver.mjs';
import { createLifestyleCanvas, renderLifestyleToCanvas, isLifestyleGoldenRatio } from '../../lib/lifestyleCanvasRenderer.mjs';
// 🆕 E134（主公军令 2026-11-11）：2.5D 暗金等高线星轨沙盘＋一键原生导航深链
import RoadtripRouteMap from './RoadtripRouteMap';
// @ts-ignore —— nativeMapDeepLink.mjs 纯 JS 逻辑核（形状由 E134 闸门守备）
import { roadtripWaypointsOf, buildMultiStopMapsUrl } from '../../lib/nativeMapDeepLink.mjs';
// 🐾 E171.4（主公军令 2026-12-20）：气场穿搭灵感笺动态同源——styleCard 覆写模板（色盘/定妆方案/质感提醒/场景时段）＋季节分桶静态兜底
import { e1714ApplyStyleCard, e1714FallbackStyleCard } from '../../lib/e1714CompanionPolish.mjs';
import type { E1714StyleCard } from '../../lib/e1714CompanionPolish.mjs';

type Lang = 'zh' | 'en' | 'fr' | 'es' | 'th' | 'vi';
export type LifestyleCardType = 'style' | 'roadtrip';

/** 🆕 E164 刀一（主公军令 2026-12-07）：动态路书对象（服务端按主人已选路线生成——route 路线名 /
 *  stops 途经点 ≤3 / tips 避坑叮嘱；严格匹配选中路线，严禁错配另一条） */
export interface E164Roadbook {
  route: string;
  stops: string[];
  tips: string;
}

/** 🆕 E164：路书模板覆写（动态路书 ⇒ 路线名/途经点/叮嘱替换静态模板；其余版式字段沿用语言模板） */
function applyRoadbook<T extends object>(tpl: T | null, book?: E164Roadbook | null): T | null {
  if (!tpl || !book || !book.route) return tpl;
  const stops = (Array.isArray(book.stops) ? book.stops : []).filter((x) => typeof x === 'string' && x).slice(0, 3);
  const waypoints = stops.length
    ? stops.map((name) => ({ name, query: name, sponsor_badge: null, secret_code: null }))
    : [{ name: book.route, query: book.route, sponsor_badge: null, secret_code: null }];
  return {
    ...tpl,
    prose: `${book.route}\n${stops.length ? stops.join(' → ') : ''}`,
    companionWhisper: book.tips || String((tpl as { companionWhisper?: unknown }).companionWhisper || ''),
    waypoints,
  } as T;
}

/**
 * 🆕 E126-刀三（主公军令 2026-11-05 晚）：Geo-Locale 解耦——路书卡按物理生活区
 * 选变体（「选中文 ≠ 人在中国」）。Intl 时区兜底解析（fail-closed：未知时区 ⇒
 * null ⇒ 回退语言基准模板，现行为零破坏）；会话内物理位置不变 ⇒ 模块级一次求值。
 */
const GEO_ZONE: string | null = resolveBrowserGeoZone();
/** 🐾 E171.4：终端时区（南半球季节镜像 / 热带常夏判据；Intl 缺席 ⇒ null ⇒ 北半球兜底） */
const LOCAL_TZ: string | null = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; } })();

/**
 * 🐾 E171.4：穿搭卡模板覆写——动态 styleCard 在场 ⇒ 与本轮对话 100% 同源（服务端 KS_STYLE 校验后随行）；
 * 缺席（解析失败 / 历史旧消息）⇒ 按当前月份季节（南北半球镜像）与本地时间分桶的静态兜底，不再硬编码棉麻与早间时段。
 */
function styleTemplateOf(lang: string, styleCard?: E1714StyleCard | null) {
  const base = getLifestyleTemplate('style', (lang as Lang), GEO_ZONE || undefined);
  if (!base) return base;
  return e1714ApplyStyleCard(base, styleCard || e1714FallbackStyleCard({ lang, now: Date.now(), timezone: LOCAL_TZ }));
}

/** 插槽自容六语字典（军令钦定 7 键对照表——逐字录入） */
const LIFESTYLE_SLOT_UI: Record<Lang, { styleTitle: string; roadtripTitle: string; viewStyle: string; viewRoadtrip: string; auraColor: string; heading: string; save: string; close: string; renderFail: string }> = {
  zh: {
    styleTitle: '✦ 气场穿搭灵感笺 ✦',
    roadtripTitle: '✦ 漫游自驾避坑路书 ✦',
    viewStyle: '查看气场穿搭卡',
    viewRoadtrip: '查看漫游路书',
    auraColor: '能量主色',
    heading: '纳气吉方',
    save: '保存高清卡片',
    close: '关闭',
    renderFail: '卡片渲染失败，请稍后再试',
  },
  en: {
    styleTitle: '✦ Aura Style Capsule ✦',
    roadtripTitle: '✦ Soul Roadtrip Guide ✦',
    viewStyle: 'View Style Capsule',
    viewRoadtrip: 'View Roadtrip Guide',
    auraColor: 'Aura Palette',
    heading: 'Auspicious Heading',
    save: 'Save High-Res Card',
    close: 'Close',
    renderFail: 'Card rendering failed, please retry',
  },
  fr: {
    styleTitle: "✦ Capsule d'Aura & Style ✦",
    roadtripTitle: "✦ Guide d'Échappée & Sérénité ✦",
    viewStyle: 'Voir la Carte de Style',
    viewRoadtrip: 'Voir le Guide',
    auraColor: "Palette d'Aura",
    heading: 'Cap Énergétique',
    save: 'Enregistrer la Carte',
    close: 'Fermer',
    renderFail: 'Échec du rendu, veuillez réessayer',
  },
  es: {
    styleTitle: '✦ Cápsula de Estilo y Aura ✦',
    roadtripTitle: '✦ Hoja de Ruta de Escape del Alma ✦',
    viewStyle: 'Ver Cápsula de Estilo',
    viewRoadtrip: 'Ver Hoja de Ruta',
    auraColor: 'Paleta de Aura',
    heading: 'Rumbo Propicio',
    save: 'Guardar Tarjeta',
    close: 'Cerrar',
    renderFail: 'Fallo al renderizar, reintenta',
  },
  th: {
    styleTitle: '✦ สารนำทางสไตล์และพลังออร่า ✦',
    roadtripTitle: '✦ บันทึกการเดินทางเพื่อการเยียวยา ✦',
    viewStyle: 'ดูการ์ดสไตล์ออร่า',
    viewRoadtrip: 'ดูบันทึกการเดินทาง',
    auraColor: 'โทนสีพลังงาน',
    heading: 'ทิศทางมงคล',
    save: 'บันทึกการ์ดความละเอียดสูง',
    close: 'ปิด',
    renderFail: 'เรนเดอร์ไม่สำเร็จ โปรดลองอีกครั้ง',
  },
  vi: {
    styleTitle: '✦ Thẻ Cảm Hứng Trang Phục Khí Chất ✦',
    roadtripTitle: '✦ Cẩm Nang Du Ngoạn Chữa Lành ✦',
    viewStyle: 'Xem Thẻ Trang Phục',
    viewRoadtrip: 'Xem Cẩm Nang Du Ngoạn',
    auraColor: 'Bảng Màu Khí Chất',
    heading: 'Hướng Cát Khí',
    save: 'Lưu Thẻ Độ Phân Giải Cao',
    close: 'Đóng',
    renderFail: 'Kết xuất thất bại, vui lòng thử lại',
  },
};

/** fail-closed 白名单判别 */
function isLifestyleCardType(v: string): v is LifestyleCardType {
  return v === 'style' || v === 'roadtrip';
}

/** 军令文件名（KindredSouls-Style/Roadtrip-YYYYMMDD.png） */
function lifestyleFileName(type: LifestyleCardType): string {
  const prefix = LIFESTYLE_FILENAME[type] || LIFESTYLE_FILENAME.style;
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `${prefix}${ymd}.png`;
}

/* ═══════════ 微缩生活卡插槽（360px 暗金胶囊）═══════════ */

export interface LifestyleMuseSlotCardProps {
  type: string;
  lang: string;
  /** 🆕 E164 刀一：动态路书（roadtrip 且已确认落地时必带；style/静态形态缺省） */
  book?: E164Roadbook | null;
  /** 🐾 E171.4：动态穿搭卡（style 型；本轮模型 KS_STYLE 校验后随行。缺席 ⇒ 季节分桶静态兜底） */
  styleCard?: E1714StyleCard | null;
  onOpen: (type: LifestyleCardType, book?: E164Roadbook | null) => void;
}

export const LifestyleMuseSlotCard: React.FC<LifestyleMuseSlotCardProps> = ({ type, lang, book, styleCard, onOpen }) => {
  if (!isLifestyleCardType(type)) return null; // fail-closed：白名单外不渲染
  const l = (LIFESTYLE_SLOT_UI as Record<string, (typeof LIFESTYLE_SLOT_UI)['zh']>)[lang] || LIFESTYLE_SLOT_UI.en;
  // 🐾 E171.4：style ⇒ 动态卡/季节兜底覆写（色盘、定妆方案、质感提醒、场景时段与本轮对话同源）；roadtrip 零改动
  const tpl = type === 'style'
    ? styleTemplateOf(lang, styleCard)
    : applyRoadbook(getLifestyleTemplate(type, (lang as Lang), GEO_ZONE || undefined), type === 'roadtrip' ? book : null);
  if (!tpl) return null; // 模板缺失 fail-closed
  const isStyle = type === 'style';
  const title = isStyle ? l.styleTitle : l.roadtripTitle;
  const palette = isStyle ? (Array.isArray(tpl.palette) ? tpl.palette.slice(0, 3) : []) : [];
  const headingName = !isStyle && tpl.heading ? String(tpl.heading.name) : '';

  /* 🐾 E134（主公军令 2026-11-11 刀一）：roadtrip 卡原位升维——上半 2.5D 暗金等高线
   *    星轨沙盘（三路牌：启程·醒神/驻足·纳气/归宿·枕星），下半灵宠温润叮嘱＋
   *    「✦ 导入原生地图，开启导航」杀手级实用按钮（多途经点 Deep Link 新标签页
   *    安全打开——对话舱状态 100% 留存不刷新）。style 卡 E124 版式零改动。
   *    🔴 零收银红线（E130）：路牌纯灵性推荐，sponsor 槽位在场不渲染。 */
  if (!isStyle) {
    const wp = roadtripWaypointsOf(tpl);
    const mapUrl = wp ? buildMultiStopMapsUrl(wp) : null;
    const routeName = book && book.route ? String(book.route).slice(0, 40) : '';
    return (
      <div
        data-testid="lifestyle-muse-slot"
        role="button"
        tabIndex={0}
        onClick={() => onOpen(type)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onOpen(type); }}
        style={{
          width: '360px', maxWidth: '100%',
          marginTop: 8, padding: '14px 14px 12px',
          background: 'rgba(14,13,18,0.9)',
          border: '1px solid rgba(212,175,55,0.4)',
          borderRadius: 14, cursor: 'pointer',
          backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
          boxShadow: '0 8px 28px rgba(0,0,0,0.5), 0 0 18px rgba(212,175,55,0.08)',
          transition: 'border-color .2s ease, box-shadow .2s ease',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(212,175,55,0.85)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(212,175,55,0.4)'; }}
      >
        {/* 标题行：路书铭题＋纳气吉方方位章 */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ fontSize: 13, letterSpacing: 1.5, color: '#F3E5AB', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {title}
          </div>
          <span style={{ flexShrink: 0, fontSize: 9.5, color: 'rgba(212,188,122,0.85)', border: '1px solid rgba(212,175,55,0.4)', borderRadius: 999, padding: '2px 8px', whiteSpace: 'nowrap' }}>
            ✧ {headingName.slice(0, 14)}
          </span>
        </div>

        {/* 🆕 E164 刀一：已选路线名（动态路书在场才渲染——严格匹配主人选中的那一条） */}
        {!!routeName && (
          <div
            data-testid="e164-roadbook-route"
            style={{ marginTop: 6, fontSize: 12.5, lineHeight: 1.4, color: '#F3E5AB', fontWeight: 700, overflowWrap: 'anywhere', wordBreak: 'break-word' }}
          >
            ✦ {routeName}
          </div>
        )}

        {/* 上半部：2.5D 暗金等高线星轨沙盘（三路牌原位升维） */}
        <RoadtripRouteMap lang={lang} waypoints={wp} height={200} />

        {/* 下半部：灵宠温润叮嘱（三行省略）＋出发吉时 */}
        <div style={{ marginTop: 10, fontSize: 10.5, lineHeight: 1.65, color: 'rgba(212,188,122,0.92)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {String(tpl.companionWhisper || '')}
        </div>
        <div style={{ marginTop: 6, fontSize: 9.5, color: 'rgba(159,199,232,0.65)' }}>
          ✧ {String(tpl.bestWindowPrefix || '')}: {String(tpl.defaultTiming || '')}
        </div>

        {/* 杀手级实用按钮：一键拉起 Google Maps / Apple Maps 多途经点导航
            （<a> 新标签页 noopener noreferrer——iOS WebKit 兼容，对话舱零跳出） */}
        {mapUrl && (
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="roadtrip-native-nav-btn"
            onClick={(e) => e.stopPropagation()}
            style={{
              display: 'block', marginTop: 10, padding: '9px 12px', borderRadius: 999,
              textAlign: 'center', textDecoration: 'none',
              background: 'linear-gradient(135deg, rgba(212,175,55,0.92), rgba(160,120,40,0.92))',
              border: '1px solid #D4AF37', color: '#141310',
              fontSize: 10.5, fontWeight: 700, letterSpacing: 0.5, cursor: 'pointer',
              boxShadow: '0 0 16px rgba(212,175,55,0.25)',
            }}
          >
            {(ROADTRIP_ROUTE_UI as Record<string, { open_native_map: string }>)[lang]?.open_native_map
              || (ROADTRIP_ROUTE_UI as Record<string, { open_native_map: string }>).en.open_native_map}
          </a>
        )}

        {/* 高清路书入口（E124 原链路保留） */}
        <button
          type="button"
          data-testid="lifestyle-slot-open"
          onClick={(e) => { e.stopPropagation(); onOpen(type); }}
          style={{
            display: 'block', width: '100%', marginTop: 8, padding: '8px 12px', borderRadius: 999, cursor: 'pointer',
            background: 'rgba(19,16,10,0.85)', border: '1px solid rgba(212,175,55,0.5)',
            color: '#E8D9A8', fontSize: 10.5, fontWeight: 700, letterSpacing: 1,
          }}
        >
          {l.viewRoadtrip}
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="lifestyle-muse-slot"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(type)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onOpen(type); }}
      style={{
        width: '360px', maxWidth: '100%',
        marginTop: 8, padding: '12px 14px',
        background: 'rgba(14,13,18,0.9)',
        border: '1px solid rgba(212,175,55,0.4)',
        borderRadius: 12, cursor: 'pointer',
        backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
        boxShadow: '0 8px 28px rgba(0,0,0,0.5), 0 0 18px rgba(212,175,55,0.08)',
        display: 'flex', flexDirection: 'column', gap: 6,
        transition: 'border-color .2s ease, box-shadow .2s ease',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(212,175,55,0.85)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(212,175,55,0.4)'; }}
    >
      {/* 🐾 E171.4：行区（徽章｜标题区｜按钮）——时段行不再挤在徽章与按钮之间（真机 390 宽中列仅余 ~100px，
          「08:00 - 10:3...」被两行夹断）；改为整卡宽独占一行置于行区之下，六语动态时段完整可读 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
      {/* 左徽章：style ⇒ 三色盘小色块（E124 版式零改动；🐾 E171.4 色值取本轮动态卡） */}
      <div
        data-testid="lifestyle-slot-emblem"
        aria-hidden="true"
        style={{
          flexShrink: 0, width: 56, height: 84,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5,
          background: 'linear-gradient(160deg, #191521, #0B0B0E)',
          border: '1px solid rgba(212,175,55,0.55)', borderRadius: 6,
          color: '#F3E5AB', textAlign: 'center',
        }}
      >
        {palette.map((p, i) => (
          <span
            key={i}
            data-testid="lifestyle-slot-swatch"
            data-hex={p.hex}
            style={{ display: 'block', width: 30, height: 13, borderRadius: 3, background: p.hex, border: '1px solid rgba(255,255,255,0.25)' }}
          />
        ))}
      </div>
      {/* 中：卡片标题＋能量主色（🐾 E171.4：弹性布局——文案区可收缩，右按钮 flex-shrink:0 锁定不挤压） */}
      <div style={{ flex: '1 1 0', minWidth: 0 }}>
        {/* 🐾 E171.4：标题单行省略（「Capsule d…」）改受控四行折行（4×16px 仍在 84px 徽章高度内）——法/西/越/泰长标题与右侧按钮（flex-shrink:0）并处时不再被截断 */}
        <div style={{ fontSize: 13, letterSpacing: 1.5, color: '#F3E5AB', fontWeight: 600, overflowWrap: 'anywhere', lineHeight: 1.25, whiteSpace: 'normal', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {title}
        </div>
        <div style={{ fontSize: 10.5, color: 'rgba(212,188,122,0.8)', marginTop: 5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          ✧ {l.auraColor}
        </div>
      </div>
      {/* 右：金色 CTA 按钮（军令钦定句式；🐾 E171.4 flex-shrink:0 锁定不挤压） */}
      <button
        type="button"
        data-testid="lifestyle-slot-open"
        onClick={(e) => { e.stopPropagation(); onOpen(type); }}
        style={{
          flexShrink: 0, padding: '8px 12px', borderRadius: 999,
          background: 'linear-gradient(135deg, rgba(212,175,55,0.92), rgba(160,120,40,0.92))',
          border: '1px solid #D4AF37', color: '#141310',
          fontSize: 10.5, fontWeight: 700, letterSpacing: 0.5, cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        {l.viewStyle}
      </button>
      </div>
      {/* 场景时段行：整卡宽、受控两行自然折行（泰/法/西/越 overflow-wrap:anywhere）；🐾 E171.4 动态 timeSlot 与高清卡同源 */}
      <div
        data-testid="lifestyle-slot-timeslot"
        style={{ width: '100%', fontSize: 9.5, color: 'rgba(159,199,232,0.65)', marginTop: 0, lineHeight: 1.5, overflowWrap: 'anywhere', wordBreak: 'break-word', whiteSpace: 'normal', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
      >
        ✧ {String(tpl.bestWindowPrefix || '') ? `${String(tpl.bestWindowPrefix || '')}: ` : ''}{String(tpl.defaultTiming || '')}
      </div>
    </div>
  );
};

/* ═══════════ 全屏 Canvas 预览弹层（1080×1748 黄金比例）═══════════ */

export interface LifestylePreviewModalProps {
  type: string | null;
  /** 🆕 E164 刀一：动态路书（在场 ⇒ 画布按已选路线渲染） */
  book?: E164Roadbook | null;
  /** 🐾 E171.4：动态穿搭卡（在场 ⇒ 画布与微缩卡同一份数据：色盘 / 定妆方案 / 质感提醒 / 场景时段） */
  styleCard?: E1714StyleCard | null;
  lang: string;
  hostName?: string;
  onClose: () => void;
}

export const LifestylePreviewModal: React.FC<LifestylePreviewModalProps> = ({ type, book, styleCard, lang, hostName, onClose }) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [renderErr, setRenderErr] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      setDataUrl(null); setRenderErr(false);
      if (!type || !isLifestyleCardType(type)) return; // fail-closed
      try {
        const tpl = type === 'style' ? styleTemplateOf(lang, styleCard) : applyRoadbook(getLifestyleTemplate(type, (lang as Lang), GEO_ZONE || undefined), book);
        if (!tpl) throw new Error('template missing');
        const canvas = createLifestyleCanvas();
        await renderLifestyleToCanvas(canvas, tpl, lang, {
          type,
          ...(hostName ? { hostName } : {}),
        });
        if (!isLifestyleGoldenRatio(canvas)) throw new Error('golden ratio lock failed');
        if (!alive) return;
        const url = canvas.toDataURL('image/png');
        if (!alive) return;
        setDataUrl(url.startsWith('data:image/png') ? url : null);
      } catch {
        if (alive) setRenderErr(true);
      }
    })();
    return () => { alive = false; };
  }, [type, lang, hostName, book, styleCard]);

  if (!type || !isLifestyleCardType(type)) return null;
  const l = (LIFESTYLE_SLOT_UI as Record<string, (typeof LIFESTYLE_SLOT_UI)['zh']>)[lang] || LIFESTYLE_SLOT_UI.en;
  const tpl = type === 'style' ? styleTemplateOf(lang, styleCard) : applyRoadbook(getLifestyleTemplate(type, (lang as Lang), GEO_ZONE || undefined), book);
  const stampName = tpl ? String(tpl.title || 'lifestyle') : 'lifestyle';
  const fileName = lifestyleFileName(type);

  return (
    <div
      role="dialog"
      aria-label={stampName}
      data-testid="lifestyle-preview-modal"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 9700,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.9)', backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)',
        padding: 16,
      }}
    >
      {dataUrl && (
        <img
          src={dataUrl}
          alt={stampName}
          draggable={false}
          style={{
            maxHeight: '78vh', maxWidth: '92vw',
            objectFit: 'contain', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'default',
            border: '1px solid rgba(212,175,55,0.45)', borderRadius: 10,
            boxShadow: '0 24px 80px rgba(0,0,0,0.7), 0 0 32px rgba(212,175,55,0.15)',
          }}
        />
      )}
      {!dataUrl && !renderErr && (
        <div style={{ color: '#D4BC7A', fontSize: 13, letterSpacing: 2 }}>✦ …✦</div>
      )}
      {!dataUrl && renderErr && (
        <div style={{ color: 'rgba(232,217,168,0.75)', fontSize: 12.5, letterSpacing: 1 }}>{l.renderFail}</div>
      )}
      <div style={{ display: 'flex', gap: 12, marginTop: 14, alignItems: 'center' }}>
        {dataUrl && (
          <a
            href={dataUrl}
            download={fileName}
            data-testid="lifestyle-preview-save"
            style={{
              padding: '10px 20px', borderRadius: 999, textDecoration: 'none',
              background: 'linear-gradient(135deg, rgba(212,175,55,0.92), rgba(160,120,40,0.92))',
              border: '1px solid #D4AF37', color: '#141310',
              fontSize: 12, fontWeight: 700, letterSpacing: 1, cursor: 'pointer',
            }}
          >
            {l.save}
          </a>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={l.close}
          style={{
            padding: '10px 16px', borderRadius: 999, cursor: 'pointer',
            background: 'rgba(19,16,10,0.85)', border: '1px solid rgba(212,175,55,0.5)',
            color: '#E8D9A8', fontSize: 12, letterSpacing: 1,
          }}
        >
          ✕ {l.close}
        </button>
      </div>
    </div>
  );
};

export default LifestyleMuseSlotCard;
