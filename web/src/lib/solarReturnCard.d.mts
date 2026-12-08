export type SolarCardLang = 'zh' | 'en' | 'fr' | 'es' | 'th' | 'vi';
export interface SolarReturnCardPayload {
  lang: SolarCardLang;
  title: string;
  sign: string;
  signLabel?: string;
  archetype?: string;
  line: string;
  cardTitle?: string;
  brand?: string;
  year?: number | string;
}
export const SOLAR_CARD_WIDTH: number;
export const SOLAR_CARD_HEIGHT: number;
export const SOLAR_ARCHETYPES: Readonly<Record<string, readonly [string, string, string, string, string, string]>>;
export function drawSolarReturnCard(canvas: HTMLCanvasElement, p: SolarReturnCardPayload): { width: number; height: number; hash: string };
export function solarSignLabel(lang: string, signEn: string): string;
export function solarArchetype(lang: string, signEn: string): string;
export function solarReturnCardToBlob(p: SolarReturnCardPayload): Promise<Blob>;
export function exportSolarReturnCard(p: SolarReturnCardPayload): Promise<{ blob: Blob; url: string; width: number; height: number; downloadErr: unknown }>;
