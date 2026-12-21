// 確度別の積み上げ色（ダッシュボードのランク別配色と同じ）
import { describe, it, expect } from 'vitest';
import { CONFIDENCE_COLORS } from '../constants';

const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const x = lum(a);
  const y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const ORDER = ['fixed', 'S', 'A', 'B', 'C', 'D'] as const;

describe('CONFIDENCE_COLORS', () => {
  it('ダッシュボードのランク別配色と同じ（契約＝#7c3aed）', () => {
    expect(CONFIDENCE_COLORS).toMatchObject({
      fixed: '#7c3aed', S: '#172554', A: '#0e7490', B: '#d97706', C: '#a8607a',
    });
  });
  it('全色が白地に対して 3:1 以上', () => {
    for (const k of ORDER) expect(ratio(CONFIDENCE_COLORS[k], '#ffffff')).toBeGreaterThanOrEqual(3);
  });
  it('積み上げで隣り合う区分の明度比が 1.3 以上（D は C と隣り合う）', () => {
    expect(ratio(CONFIDENCE_COLORS.C, CONFIDENCE_COLORS.D)).toBeGreaterThanOrEqual(1.3);
  });
});
