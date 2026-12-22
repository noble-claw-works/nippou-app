import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// 月カード(PeriodAchievementCard)の小文字(9〜11px)が実背景に対し 4.5:1 以上か
function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

describe('PeriodAchievementCard 小文字コントラスト', () => {
  const src = readFileSync(
    resolve(__dirname, '../components/sales/PeriodAchievementCard.tsx'),
    'utf8',
  );

  it('9〜11px 文字に gray-300/400/500 を使わない', () => {
    const small = src.split('\n').filter((l) => /text-\[(9|10|11)px\]/.test(l));
    expect(small.length).toBeGreaterThan(0);
    for (const l of small) expect(l).not.toMatch(/text-gray-[345]00/);
  });

  it('gray-600 は最も濃い背景(blue-50/gray-50/white)で 4.5:1 以上', () => {
    for (const bg of ['#eff6ff', '#f9fafb', '#ffffff']) {
      expect(ratio('#4b5563', bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
