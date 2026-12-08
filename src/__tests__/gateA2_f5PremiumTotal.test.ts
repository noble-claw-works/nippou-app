// gateA2_f5PremiumTotal.test.ts — F5: 一時払の提案商品があるときの合計表示
import { describe, it, expect } from 'vitest';
import { formatPremiumTotal, sumLumpSumPremium } from '../utils/premiumTotal';
import type { ProposalProduct } from '../types';

const prod = (o: Partial<ProposalProduct>): ProposalProduct => ({
  id: 'x', productCategory: 'life', productName: '商品', insurer: 'メットライフ生命',
  insuredPersonId: 'p1', monthlyPremium: 0, memo: '', ...o,
} as ProposalProduct);

describe('F5 合計表示', () => {
  it('一時払のみ（伝票013）→ 合計 月払 ¥0 / 月・一時払 ¥2,000,000', () => {
    const ps = [prod({ paymentMode: 'lump', lumpSumPremium: 2000000 })];
    expect(sumLumpSumPremium(ps)).toBe(2000000);
    expect(formatPremiumTotal(ps)).toBe('合計 月払 ¥0 / 月・一時払 ¥2,000,000');
  });
  it('月払＋一時払の混在', () => {
    const ps = [prod({ monthlyPremium: 12000 }), prod({ paymentMode: 'lump', lumpSumPremium: 500000 })];
    expect(formatPremiumTotal(ps)).toBe('合計 月払 ¥12,000 / 月・一時払 ¥500,000');
  });
  it('一時払が無ければ従来どおり', () => {
    expect(formatPremiumTotal([prod({ monthlyPremium: 8000 })])).toBe('合計月払 ¥8,000 / 月');
    expect(formatPremiumTotal([])).toBe('合計月払 ¥0 / 月');
  });
  it('paymentMode が lump 以外なら lumpSumPremium が残っていても加算しない', () => {
    expect(sumLumpSumPremium([prod({ paymentMode: 'monthly', lumpSumPremium: 100 })])).toBe(0);
  });
});
