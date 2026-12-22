/**
 * opportunityOutcome.ts — 成約判定の単一の真実（tldv WP-A / 2026-12-22）
 *
 * status は保存値ではなく「成立日」から導出する。保存時・読込時の両方で再計算するため、
 * 成立日を消せば商談中へ戻る。営業実績（契約日のみで成立）はここでは扱わない。
 *
 * 判定:
 *   1. 失注（stage / status / 失注日）→ lost（最優先）
 *   2. 生きている商品（失注でない商品）がある → 全商品の成立日が入っていれば won。
 *      一部だけなら商談中（主上確定 2026-12-22）。段階は一番進んでいない生きた商品の段階
 *   3. 商品0件（旧データ）→ 案件 milestones の成立日（損保は始期日と表示。同一データ）があれば won
 */
import type { Opportunity } from "../types";
import { TLDV_PROVISIONAL } from "../config/tldvProvisional";

export type OpportunityOutcome = "open" | "won" | "lost";

function liveProducts(opp: Opportunity) {
  return (opp.proposalProducts ?? []).filter((p) => p.stage !== "lost" && p.milestones?.lostDate == null);
}

/** 商品の成立判定。商品に milestones が無ければ案件の成立日を引き継ぐ */
function isEstablished(opp: Opportunity, p: ReturnType<typeof liveProducts>[number]): boolean {
  const ms = p.milestones ?? opp.milestones;
  return ms?.establishedDate != null;
}

export function opportunityOutcome(opp: Opportunity): OpportunityOutcome {
  if (opp.stage === "lost" || opp.status === "lost" || opp.milestones?.lostDate != null) return "lost";
  const live = liveProducts(opp);
  if (live.length === 0) {
    const m = opp.milestones;
    return m?.establishedDate != null ? "won" : "open";
  }
  const n = live.filter((p) => isEstablished(opp, p)).length;
  if (n === live.length) return "won";
  if (n > 0 && TLDV_PROVISIONAL.partialEstablishedOutcome === "won") return "won";
  return "open";
}

/**
 * status を成立日から再計算した案件を返す（保存時・読込時の共通関数）。
 * 成約でないのに stage が issued なら、直前の段（無ければ contract）へ戻す。
 */
export function withDerivedOutcome<T extends Opportunity>(opp: T, today: string): T {
  const outcome = opportunityOutcome(opp);
  let next: T = opp;
  if (outcome === "won") {
    if (opp.status !== "won") next = { ...next, status: "won", actualCloseDate: opp.actualCloseDate ?? today };
    if (next.stage !== "issued") next = { ...next, stage: "issued" };
  } else if (outcome === "lost") {
    if (opp.status !== "lost") next = { ...next, status: "lost", actualCloseDate: opp.actualCloseDate ?? today };
  } else {
    if (opp.status === "won" || opp.status === "lost") {
      const { actualCloseDate: _drop, ...rest } = next;
      void _drop;
      next = { ...rest, status: "open" } as T;
    }
    if (next.stage === "issued") {
      const prev = [...(opp.stageHistory ?? [])].reverse().find((h) => h.stage !== "issued" && h.stage !== "lost");
      next = { ...next, stage: prev?.stage ?? "contract" };
    }
  }
  return next;
}
