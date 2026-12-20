import { describe, it, expect } from 'vitest';
import { todoDueDateClass } from '../utils/todoDueDateClass';

// Tailwind 既定色の WCAG コントラスト比
const HEX: Record<string, string> = {
  'red-50': '#fef2f2', 'amber-50': '#fffbeb', white: '#ffffff',
  'red-700': '#b91c1c', 'amber-800': '#92400e', 'gray-500': '#6b7280',
};
function lum(hex: string): number {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(fg: string, bg: string): number {
  const [a, b] = [lum(HEX[fg]), lum(HEX[bg])].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
const color = (cls: string) => cls.replace('text-', '');

describe('ToDo 期限日の文字色のコントラスト', () => {
  it('期限切れ行（red-50 背景）で 4.5:1 以上', () => {
    expect(ratio(color(todoDueDateClass(true, false)), 'red-50')).toBeGreaterThanOrEqual(4.5);
  });
  it('今日期限行（amber-50 背景）で 4.5:1 以上', () => {
    expect(ratio(color(todoDueDateClass(false, true)), 'amber-50')).toBeGreaterThanOrEqual(4.5);
  });
  it('通常行（白背景）は従来どおり gray-500 で 4.5:1 以上', () => {
    expect(todoDueDateClass(false, false)).toBe('text-gray-500');
    expect(ratio('gray-500', 'white')).toBeGreaterThanOrEqual(4.5);
  });
  it('旧色 gray-500 は red-50 上で 4.5:1 未満だった（回帰の根拠）', () => {
    expect(ratio('gray-500', 'red-50')).toBeLessThan(4.5);
  });
});
