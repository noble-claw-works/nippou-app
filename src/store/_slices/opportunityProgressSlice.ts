// =====================================================
// Opportunity progress slice — applyOpportunityProgress (#305 H1/H2)
// 案件詳細「ステージを変更」と日報「商談活動報告」の共通の更新口。
// =====================================================
import type { StateCreator } from "zustand";
import type { AppState } from "../_internal/types";
import { computeOpportunityProgress } from "../../utils/opportunityProgress";
import { recordStageChangeActivity } from "../../utils/stageChangeActivity";

export const createOpportunityProgressSlice: StateCreator<
  AppState,
  [],
  [],
  Pick<AppState, "applyOpportunityProgress">
> = (set, get) => ({
  applyOpportunityProgress: (oppId, input, opts) => {
    const prev = get().opportunities.find((o) => o.id === oppId);
    if (!prev) return null;
    const result = computeOpportunityProgress(prev, input, get().taskTemplates, opts);
    const updated = get().opportunities.map((o) => (o.id === oppId ? result.opp : o));
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem("nippou.opportunities.v2", JSON.stringify(updated));
    }
    set({ opportunities: updated });
    if (result.stageChange) {
      recordStageChangeActivity(
        get(),
        { id: prev.id, title: prev.title, stage: result.stageChange.from },
        result.stageChange.to,
        input.note,
        { date: input.date, userId: input.userId },
      );
    }
    return result;
  },
});
