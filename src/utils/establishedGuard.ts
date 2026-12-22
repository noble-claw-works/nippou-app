// establishedGuard.ts — 成立日の取り消し・成約案件の商品ロック解除の権限（主上確定 2026-12-22）
// 管理者ロール（Role "admin"）だけが可能。一般・上長・経営者は不可。
// 注意: utils/roles.ts の isAdmin() は上長(manager)の意味。ここでは使わない。
// AdminPage の「システム管理者のみ」は同じ role==="admin" だが、画面アクセス制御であり本関数とは別物。
import type { Opportunity, ProposalProduct, Role } from "../types";

export function canUnlockEstablished(role: Role | undefined): boolean {
  return role === "admin";
}

/**
 * 保存時の権限ガード（ストア側）。管理者以外は
 * - 既に成立日がある商品の成立日を消す／変える
 * - 成立日がある商品（ロック対象）を削除する
 * ことができない（元の商品・成立日に戻す）。
 */
export function guardEstablishedProducts(
  prev: ProposalProduct[],
  next: ProposalProduct[],
  role: Role | undefined,
): ProposalProduct[] {
  if (canUnlockEstablished(role)) return next;
  const kept = next.map((p) => {
    const before = prev.find((q) => q.id === p.id);
    const est = before?.milestones?.establishedDate;
    if (!est || p.milestones?.establishedDate === est) return p;
    return { ...p, milestones: { ...(p.milestones ?? {}), establishedDate: est } };
  });
  const restored = prev.filter(
    (q) => q.milestones?.establishedDate && !next.some((p) => p.id === q.id),
  );
  return [...kept, ...restored];
}

/** updateOpportunity の patch にガードを適用する（proposalProducts を含まない patch はそのまま） */
export function guardEstablishedPatch(
  opp: Opportunity,
  patch: Partial<Opportunity>,
  role: Role | undefined,
): Partial<Opportunity> {
  if (patch.proposalProducts === undefined) return patch;
  return {
    ...patch,
    proposalProducts: guardEstablishedProducts(opp.proposalProducts ?? [], patch.proposalProducts, role),
  };
}
