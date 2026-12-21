import { useState } from "react";
import { format } from "date-fns";
import type { Opportunity, LostReason } from "../../types";
import { useAppStore } from "../../store";
import { stageFromMilestones } from "../../utils/opportunityStage";

// LostStageAction — 日付で決まらない「失注」だけを残した操作（ステージ自体は自動判定）
const LOST_REASONS: Record<LostReason, string> = {
  price: "保険料が高い",
  competitor: "他社に決まった",
  family_oppose: "家族の反対",
  health_decline: "健康上の理由で加入不可",
  no_need: "必要性を感じない",
  timing: "タイミングが合わない",
  budget: "予算不足",
  undecided: "検討を保留",
  lost_contact: "連絡が取れなくなった",
  other: "その他",
};

export function LostStageAction({ opp }: { opp: Opportunity }) {
  const changeOpportunityStage = useAppStore((s) => s.changeOpportunityStage);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<LostReason>("other");
  const [detail, setDetail] = useState("");
  const isLost = opp.stage === "lost";

  if (isLost) {
    const restore = () => {
      const rest = { ...(opp.milestones ?? {}) };
      delete rest.lostDate;
      const back = stageFromMilestones(opp, rest);
      changeOpportunityStage(opp.id, back, undefined, undefined, { clearLaterDates: true });
    };
    return (
      <button type="button" onClick={restore} className="text-sm text-blue-700 hover:underline">
        失注を取り消す
      </button>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-red-700 hover:underline">
        失注にする
      </button>
    );
  }
  const save = () => {
    changeOpportunityStage(opp.id, "lost", undefined, undefined, {
      clearLaterDates: false,
      date: format(new Date(), "yyyy-MM-dd"),
      lostReason: reason,
      lostReasonDetail: detail || undefined,
    });
    setOpen(false);
  };
  return (
    <div className="w-full max-w-sm space-y-2 p-3 border rounded-lg bg-white" data-testid="lost-form">
      <label className="block text-xs text-gray-700">
        失注理由
        <select
          className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          value={reason}
          onChange={(e) => setReason(e.target.value as LostReason)}
        >
          {(Object.entries(LOST_REASONS) as [LostReason, string][]).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </label>
      <input
        type="text"
        aria-label="失注の詳細"
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        placeholder="詳細メモ（任意）"
        value={detail}
        onChange={(e) => setDetail(e.target.value)}
      />
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={() => setOpen(false)} className="px-3 py-1.5 text-sm text-gray-700 border border-gray-300 rounded-lg">キャンセル</button>
        <button type="button" onClick={save} className="px-3 py-1.5 text-sm text-white bg-red-700 rounded-lg">失注にする</button>
      </div>
    </div>
  );
}
