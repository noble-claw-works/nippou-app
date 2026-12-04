/**
 * opportunityStageSelectors.ts — アクティブ案件判定・代表案件選定・タブ導出（G2 で opportunityStage.ts から分離）
 * opportunityStage.ts から re-export されるため、import 側は従来どおり。
 */
import type { Opportunity } from "../types";
import {
  FUNNEL_ORDER,
  latestProposalDate,
  type StageTabKey7,
} from "./opportunityStage";
import type { OpportunityStage } from "../types";
import { currentStage } from "./currentStage";

function funnelIndex(stage: OpportunityStage): number {
  return FUNNEL_ORDER.indexOf(stage);
}

// ─── B3-2-3. アクティブ案件判定 ─────────────────────────────────────────────────
/**
 * アクティブ案件判定:
 * status ∈ {open, on_hold} かつ stage != 'lost' かつ effectiveStage != 'issued'
 */
export function isActiveOpp(opp: Opportunity): boolean {
  if (opp.status === "won" || opp.status === "lost") return false;
  if (opp.stage === "lost") return false;
  if (opp.milestones?.lostDate != null) return false;
  if (currentStage(opp) === "issued") return false;
  return true;
}

// ─── B3-3-4. 世帯のアクティブ案件一覧・代表案件選定 ─────────────────────────────
/**
 * 特定世帯のアクティブ案件一覧を返す。
 */
export function householdActiveOpps(
  opps: Opportunity[],
  householdId: string,
): Opportunity[] {
  return opps.filter((o) => o.householdId === householdId && isActiveOpp(o));
}

/**
 * アクティブ案件の中から「代表」を選ぶ。
 * 優先キー:
 *   1. 実効ステージが最も進んでいる（FUNNEL_ORDER の index 最大）
 *   2. 同率なら updatedAt が最も新しい
 * 空なら null を返す。
 */
export function representativeOpp(
  activeOpps: Opportunity[],
): Opportunity | null {
  if (activeOpps.length === 0) return null;

  return activeOpps.reduce((best, opp) => {
    const bestIdx = funnelIndex(currentStage(best));
    const oppIdx = funnelIndex(currentStage(opp));
    if (oppIdx > bestIdx) return opp;
    if (oppIdx < bestIdx) return best;
    // 同率 → updatedAt 最新
    return opp.updatedAt > best.updatedAt ? opp : best;
  });
}

// ─── ADR-B4 v2 §B4-3-3. tabOf（7タブ・日付駆動） ────────────────────────────────
/**
 * 案件 → 7タブキー導出（ADR-B4 v2 §B4-3 確定真理値表）
 *
 * 判定順:
 *   1. 失注日 or stage=lost or status=lost → 'lost'
 *   2. 実効ステージ → STAGE_TO_TAB で変換
 */
export function tabOf(opp: Opportunity): StageTabKey7 {
  // 失注最優先（milestones.lostDate / stage / status）
  if (
    opp.stage === "lost" ||
    opp.status === "lost" ||
    opp.milestones?.lostDate != null
  ) {
    return "lost";
  }

  // D-4: 詳細ヘッダと同じ単一の真実（currentStage）でタブを決める
  return currentStage(opp);
}

// ─── 後方互換: isVisited（廃止・stageFromMilestones に吸収） ─────────────────────
/**
 * @deprecated ADR-B4 v2 で廃止。stageFromMilestones / tabOf を使うこと。
 * 後方互換のため残す（既存テスト参照あり）。
 * 初回相談日あり かつ 提案日なし → true。
 */
export function isVisited(opp: Opportunity): boolean {
  const m = opp.milestones;
  const hasFirstConsult = m?.firstConsultDate != null;
  const notProposedYet = latestProposalDate(opp) == null;
  return hasFirstConsult && notProposedYet;
}
