/** E120 1:1.618 破冰密函 Canvas 离屏渲染引擎类型声明（amuletCanvasRenderer.mjs） */
import type { AmuletTemplateContentRow } from './amuletTemplates.d.mts';
export interface AmuletDimensions { width: number; height: number; }
export interface AmuletLayoutAnchors {
  titleY: number; subtitleY: number; hostLineY: number;
  totemCenterY: number; totemSize: number;
  proseTopY: number; textSafeBottomY: number;
  windowPlateY: number; separatorY: number; domainY: number; stampY: number;
  frameOuterInset: number; frameInnerInset: number; textMaxWidth: number;
}
export interface LocaleCanvasConfigRow {
  proseFontSize: number;
  whisperFontSize: number;
  lineHeight: number;
  fontFamily: string;
  topPaddingOffset: number;
  stack: string;
}
export interface AmuletRenderOptions {
  hostName?: string;
  partnerName?: string;
  type?: string;
  hashId?: string;
  /** E168（主公军令 2026-12-13）：apology 型恒走「纯净信笺」版式——画布内仅标题 / 牌名副标 / 第一人称正文 / 收尾短句；灵宠密语、区标、吉时标牌、宿主落款一律不入画（moonLayers 已退役） */
}
export const AMULET_DIMENSIONS: AmuletDimensions;
export const GOLDEN_RATIO_TOLERANCE: number;
export const AMULET_OFFICIAL_DOMAIN: string;
export const AMULET_STAMP_PREFIX: string;
export const AMULET_LAYOUT_ANCHORS: AmuletLayoutAnchors;
export const LOCALE_CANVAS_CONFIG: Readonly<Record<string, LocaleCanvasConfigRow>>;
export function composeAmuletStamp(type: string | null | undefined, locale: string, hashId?: string): string;
export function renderAmuletToCanvas(
  canvas: HTMLCanvasElement,
  template: AmuletTemplateContentRow,
  locale: string,
  options?: AmuletRenderOptions
): Promise<HTMLCanvasElement>;
/** 🆕 E167：密函副标题——牌名 · 牌位 · 编号动态输出（zh/th/vi 态替换夹带英文牌名的模板副标题；其余语种原样返回） */
export function composeMoonLetterSubtitle(template: Partial<AmuletTemplateContentRow> | null | undefined, locale: string): string;
export function createAmuletCanvas(): HTMLCanvasElement;
export function isGoldenRatioCanvas(canvas: { width: number; height: number }): boolean;
