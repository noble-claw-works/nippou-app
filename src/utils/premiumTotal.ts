/**
 * premiumTotal.ts — 提案商品の合計保険料表示（F5）
 *
 * 一時払の商品は monthlyPremium=0 のため「合計月払 ¥0 / 月」になり誤解を招く。
 * 一時払の提案商品があるときは「合計 月払 ¥X / 月・一時払 ¥Y」と併記する。
 * 一時払が無ければ従来どおり「合計月払 ¥X / 月」。
 */
import type { ProposalProduct } from "../types";

const yen = (n: number) => `¥${n.toLocaleString("ja-JP")}`;

export function sumLumpSumPremium(products: ProposalProduct[]): number {
  return products.reduce(
    (sum, p) => sum + (p.paymentMode === "lump" ? p.lumpSumPremium ?? 0 : 0),
    0,
  );
}

export function sumMonthlyOnly(products: ProposalProduct[]): number {
  return products.reduce((sum, p) => sum + (p.monthlyPremium || 0), 0);
}

/** カード/合計欄の表示文字列 */
export function formatPremiumTotal(products: ProposalProduct[]): string {
  const monthly = sumMonthlyOnly(products);
  const lump = sumLumpSumPremium(products);
  if (lump > 0) return `合計 月払 ${yen(monthly)} / 月・一時払 ${yen(lump)}`;
  return `合計月払 ${yen(monthly)} / 月`;
}
