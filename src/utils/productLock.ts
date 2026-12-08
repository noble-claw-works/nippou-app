import type { Opportunity, ProposalProduct } from "../types";

/** 成立（issued/won）案件・契約発行済みの商品は削除させない（契約との紐づけ元を失い、一覧カードが空になるため） */
export function isProductLocked(opp: Opportunity, pp: ProposalProduct): boolean {
  return (
    opp.stage === "issued" ||
    (opp as { status?: string }).status === "won" ||
    Boolean(pp.reflection?.resultPolicyId)
  );
}

