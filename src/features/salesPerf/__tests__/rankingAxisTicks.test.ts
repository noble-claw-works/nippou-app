import { describe, it, expect } from 'vitest';
import {
  rankingAxisMax,
  RANKING_AXIS_DOMAIN,
  formatRankingTick,
} from '../components/charts/rankingAxis';

describe('担当者別進捗ランキングの x 軸', () => {
  it('上限は最大値を整数に切り上げる（3.2% → 4%）', () => {
    expect(rankingAxisMax(3.2)).toBe(4);
    expect(rankingAxisMax(3)).toBe(3);
    expect(rankingAxisMax(120.4)).toBe(121);
  });

  it('値がすべて 0 でも上限は 1% 以上', () => {
    expect(rankingAxisMax(0)).toBe(1);
  });

  it('下限は 0 で、上限は関数で決まる', () => {
    expect(RANKING_AXIS_DOMAIN[0]).toBe(0);
    expect(RANKING_AXIS_DOMAIN[1](2.5)).toBe(3);
  });

  it('目盛ラベルは値をそのまま % 表示する（四捨五入で重複させない）', () => {
    expect(formatRankingTick(0)).toBe('0%');
    expect(formatRankingTick(3)).toBe('3%');
    expect(formatRankingTick(4)).toBe('4%');
  });
});
