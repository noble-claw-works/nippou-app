import { describe, it, expect } from 'vitest';
import {
  TEXT_COLOR_HEX, WCAG_AA_NORMAL, contrastRatio,
} from '../config/contrastColors';

const BG_TINTS = ['#ffffff', '#f9fafb', '#eff6ff'];
const PASS = [
  'gray-600', 'gray-700', 'orange-700', 'amber-700', 'yellow-700', 'green-700',
  'emerald-700', 'red-700', 'blue-600', 'blue-700', 'sky-700',
] as const;

describe('文字色コントラスト（WCAG AA）', () => {
  it.each(PASS)('%s は白・薄灰・薄青地で 4.5:1 以上', (name) => {
    for (const bg of BG_TINTS) {
      expect(contrastRatio(TEXT_COLOR_HEX[name], bg)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    }
  });

  it('red-600 は白地で 4.5:1 以上', () => {
    expect(contrastRatio(TEXT_COLOR_HEX['red-600'])).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
  });

  it('不合格色 orange-600 は 3.58:1 前後で基準未満（朱雀 8c56）', () => {
    const r = contrastRatio(TEXT_COLOR_HEX['orange-600']);
    expect(r).toBeGreaterThan(3.4);
    expect(r).toBeLessThan(WCAG_AA_NORMAL);
  });

  it('gray-400 は基準未満', () => {
    expect(contrastRatio(TEXT_COLOR_HEX['gray-400'])).toBeLessThan(WCAG_AA_NORMAL);
  });
});
