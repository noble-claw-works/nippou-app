/**
 * 文字色コントラスト（WCAG 2.x）。ダッシュボード等の白地に載せる文字色の基準を1か所に集約。
 * 通常文字 4.5:1 以上 / 大きな文字（24px 以上、または 18.66px 太字以上）は 3:1 以上。
 */
export const WCAG_AA_NORMAL = 4.5;
export const WCAG_AA_LARGE = 3;

/** Tailwind v4 既定パレットの hex（文字色として許可する濃さ） */
export const TEXT_COLOR_HEX = {
  'gray-600': '#4b5563',
  'gray-700': '#374151',
  'orange-700': '#c2410c',
  'amber-700': '#b45309',
  'yellow-700': '#a16207',
  'green-700': '#15803d',
  'emerald-700': '#047857',
  'red-600': '#dc2626',
  'red-700': '#b91c1c',
  'blue-600': '#2563eb',
  'blue-700': '#1d4ed8',
  'sky-700': '#0369a1',
  /** 参考: 不合格だった淡色 */
  'orange-600': '#ea580c',
  'gray-500': '#6b7280',
  'gray-400': '#9ca3af',
} as const;

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastRatio(fg: string, bg = '#ffffff'): number {
  const a = relativeLuminance(fg);
  const b = relativeLuminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
