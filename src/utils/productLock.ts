import type { Opportunity, ProposalProduct, Role } from "../types";
import { canUnlockEstablished } from "./establishedGuard";

/** 成立（issued/won）案件・契約発行済みの商品は削除させない（契約との紐づけ元を失い、一覧カードが空になるため） */
export function isProductLocked(
  opp: Opportunity,
  pp: ProposalProduct,
  role?: Role,
): boolean {
  if (canUnlockEstablished(role)) return false; // 管理者だけロック解除可（主上確定 2026-12-22）
  return (
    opp.stage === "issued" ||
    (opp as { status?: string }).status === "won" ||
    Boolean(pp.reflection?.resultPolicyId)
  );
}

