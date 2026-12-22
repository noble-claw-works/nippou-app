// establishmentLabel.ts — 成立日/始期日の表示ラベル（2026-12-22 主上確定）
// 始期日と成立日は同じデータ（milestones.establishedDate）。生保=「成立日」、損保=「始期日」と表示だけ違う。
import type { ProposalProduct } from "../types";

export const LABEL_ESTABLISHED = "成立日";
export const LABEL_INCEPTION = "始期日";
export const LABEL_MIXED = "成立日/始期日";

/** 損保の種目（auto/fire/liability）。insurerKindForCategory の non_life と同じ範囲 */
const NONLIFE_CATEGORIES: ReadonlySet<string> = new Set(["auto", "fire", "liability"]);

export function isNonLifeCategory(category: string | undefined): boolean {
  return category != null && NONLIFE_CATEGORIES.has(category);
}

/** 種目の並びから見出しを決める。損保のみ=始期日 / 生保系のみ・空=成立日 / 混在=成立日/始期日 */
export function establishmentLabel(categories: ReadonlyArray<string | undefined>): string {
  if (categories.length === 0) return LABEL_ESTABLISHED;
  const nl = categories.filter(isNonLifeCategory).length;
  if (nl === 0) return LABEL_ESTABLISHED;
  return nl === categories.length ? LABEL_INCEPTION : LABEL_MIXED;
}

export function establishmentLabelForProducts(
  products: ReadonlyArray<Pick<ProposalProduct, "productCategory">>,
): string {
  return establishmentLabel(products.map((p) => p.productCategory));
}
