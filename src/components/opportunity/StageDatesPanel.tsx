// StageDatesPanel.tsx — 案件詳細: 各段の進入日を表示・手修正（B1）
// 段変更時に空欄の進入日は自動で今日が入る。ここでは誤りを手で直せる。
// GateA6: 開いただけでは何も書かない（「今日」ボタンは出さない）。提案⇄修正は日付に追従。
import { format } from "date-fns";
import type { Opportunity, ContractMilestones } from "../../types";
import { MilestoneDateField } from "../../pages/HouseholdBatchEntryPage/MilestoneDateField";
import {
  focusStageDateField,
  getMilestoneOrderHints,
  stageDateFieldId,
} from "../../utils/milestoneOrderHint";
import {
  STAGE_MILESTONE_KEY,
  STAGE_ORDER_7,
  TAB_META,
  normalizeStage,
} from "../../utils/opportunityStage";
import { syncStageWithDates } from "../../utils/stageDateSync";
import { currentStage } from "../../utils/currentStage";

interface Props {
  opp: Opportunity;
  onChange: (milestones: ContractMilestones) => void;
}

export function StageDatesPanel({ opp, onChange }: Props) {
  const today = format(new Date(), "yyyy-MM-dd");
  const m = opp.milestones ?? {};
  const stage = normalizeStage(opp.stage);
  const showLost = stage === "lost" || m.lostDate != null;
  const stages = showLost ? [...STAGE_ORDER_7, "lost" as const] : STAGE_ORDER_7;
  const warnings = getMilestoneOrderHints(opp.milestones, today);

  const set = (key: keyof ContractMilestones, v: string | undefined) => {
    const next: ContractMilestones = { ...m };
    if (v) next[key] = v;
    else delete next[key];
    const prevStage = currentStage(opp); // 保存前の段（props の opp は保存前）
    onChange(next);
    syncStageWithDates(opp.id, prevStage);
  };

  return (
    <div className="mt-3" data-testid="stage-dates-panel">
      <p className="text-xs text-gray-500 mb-1">各段の日付（ステージ変更時に自動記録・ここで修正できます）</p>
      {/* D6: 横並びをやめて縦並び */}
      <div className="flex flex-col gap-2 max-w-xs" data-testid="stage-dates-list">
        {stages.map((st) => {
          const label = TAB_META.find((t) => t.key === st)!.label;
          const key = STAGE_MILESTONE_KEY[st];
          return (
            <div key={st} id={stageDateFieldId(key)}>
              <MilestoneDateField
                label={`${label}日`}
                value={m[key]}
                today={today}
                showToday={false}
                onChange={(v) => set(key, v)}
              />
            </div>
          );
        })}
      </div>
      {warnings.length > 0 && (
        <div className="text-xs text-amber-600 mt-1" data-testid="stage-dates-order-warning">
          <p>⚠ 日付の順序が逆です</p>
          <ul className="mt-0.5 flex flex-col gap-1">
            {warnings.map((w) => (
              <li key={`${w.earlier}-${w.later}`}>
                <span>{w.message}</span>
                <span className="ml-1 inline-flex gap-1">
                  {w.fixOrder.map((k) => (
                    <button
                      key={k}
                      type="button"
                      className="underline text-blue-600 hover:text-blue-800"
                      onClick={() => focusStageDateField(k)}
                    >
                      {k === w.earlier ? w.earlierLabel : w.laterLabel}を直す
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
