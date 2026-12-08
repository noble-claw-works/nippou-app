// stageDateSync.ts — 案件詳細で日付を手で直したとき、提案⇄修正のステージを日付に合わせる（GateA6 不具合1）
// 規則（G2）: 修正日が提案日以後なら「修正」。修正日が無い／提案日より前なら「提案」。
// 提案・修正以外の段（契約手続中・発行など）は、ここでは動かさない（ステージ変更で行う）。
import type { Opportunity, OpportunityStage } from "../types";
import { currentStage } from "./currentStage";
import {
  latestProposalDate,
  latestRevisionDate,
  stageFromMilestones,
} from "./opportunityStage";
import { useAppStore } from "../store";

const SYNCABLE: OpportunityStage[] = ["proposed", "revising"];
// r6d: 初回相談・LP提案の案件に提案日などを入れたときも、前へ進む移行は履歴・活動付きで記録する
const FORWARD_FROM: OpportunityStage[] = ["first_consult", "lifeplan"];
const FORWARD_TO: OpportunityStage[] = ["lifeplan", "proposed", "revising"];
const ORDER: OpportunityStage[] = ["first_consult", "lifeplan", "proposed", "revising"];

/** 日付から導いた段が現在段と食い違うときだけ、移すべき段と到達日を返す */
export function revisingSyncTarget(
  opp: Opportunity,
  prevStage?: OpportunityStage,
): { to: OpportunityStage; date: string } | null {
  // r6a: 進捗記録の無い案件は currentStage が日付導出になり、保存後は既に「修正」に見える。
  // 保存前の段（prevStage）と比べないと、ステージ変更（活動+1）が記録されない
  const cur = prevStage ?? currentStage(opp);
  // 商品の律速を入れず、案件の日付（milestones・提案ラウンド）だけで判定する
  const derived = stageFromMilestones(opp, opp.milestones);
  if (derived === cur) return null;
  const forward =
    FORWARD_FROM.includes(cur) &&
    FORWARD_TO.includes(derived) &&
    ORDER.indexOf(derived) > ORDER.indexOf(cur);
  const swap = SYNCABLE.includes(cur) && SYNCABLE.includes(derived);
  if (!forward && !swap) return null;
  const date =
    derived === "revising"
      ? latestRevisionDate(opp)
      : derived === "proposed"
        ? latestProposalDate(opp)
        : opp.milestones?.lifePlanDate;
  if (!date) return null;
  return { to: derived, date };
}

/** 保存直後に呼ぶ。食い違いがあれば履歴・活動付きでステージを移す（日付は消さない） */
export function syncStageWithDates(oppId: string, prevStage?: OpportunityStage): void {
  const st = useAppStore.getState();
  const opp = st.opportunities.find((o) => o.id === oppId);
  if (!opp) return;
  const t = revisingSyncTarget(opp, prevStage);
  if (!t) return;
  st.changeOpportunityStage(oppId, t.to, undefined, undefined, {
    date: t.date,
    clearLaterDates: false,
    // r7: 進捗記録の無い案件は保存後の currentStage が既に移った先になり「変化なし」と判定される。保存前の段から移す
    fromStage: prevStage ?? currentStage(opp),
  });
}
