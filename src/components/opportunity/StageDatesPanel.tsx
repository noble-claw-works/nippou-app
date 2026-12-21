// StageDatesPanel.tsx — 案件詳細: 各段の進入日を表示（B1）
// W6 Q1=案A: 日付は活動（商談活動報告・日報の実績・「ステージを変更」）の結果。ここは表示のみで直接編集しない。
// 日付を直したいときは元の活動（活動履歴の行）を開いて直す。
import { format } from "date-fns";
import type { Opportunity, OpportunityStage } from "../../types";
import {
  getMilestoneOrderHints,
  stageDateFieldId,
} from "../../utils/milestoneOrderHint";
import {
  STAGE_MILESTONE_KEY,
  STAGE_ORDER_7,
  TAB_META,
} from "../../utils/opportunityStage";

/** 商品ごとに持つ段（契約予定・契約・成立）。案件単位の日付からは外す */
const PRODUCT_STAGES: OpportunityStage[] = ["contract_pending", "contract", "issued"];

interface Props {
  opp: Opportunity;
}

function formatDate(v: string): string {
  const [y, m, d] = v.split("-");
  return y && m && d ? `${y}/${m}/${d}` : v;
}

export function StageDatesPanel({ opp }: Props) {
  const today = format(new Date(), "yyyy-MM-dd");
  const m = opp.milestones ?? {};
  // 契約予定日・契約日・成立日は商品ごと（商品タブ）。案件の各段の日付は 初回相談〜修正 と 失注日
  const stages: OpportunityStage[] = [...STAGE_ORDER_7.filter((s) => !PRODUCT_STAGES.includes(s)), "lost"];
  const warnings = getMilestoneOrderHints(opp.milestones, today);

  return (
    <div className="mt-3" data-testid="stage-dates-panel">
      <p className="text-xs text-gray-500 mb-1">
        各段の日付（活動を記録すると自動で入ります。直すときは活動履歴の該当の活動を開いてください）
      </p>
      {/* D6: 縦並び */}
      <dl className="flex flex-col gap-1.5 max-w-xs" data-testid="stage-dates-list">
        {stages.map((st) => {
          const label = TAB_META.find((t) => t.key === st)!.label;
          const key = STAGE_MILESTONE_KEY[st];
          const v = m[key];
          return (
            <div
              key={st}
              id={stageDateFieldId(key)}
              className="flex items-baseline justify-between gap-3 text-sm"
              data-testid={`stage-date-${key}`}
            >
              <dt className="text-gray-600">{label}日</dt>
              <dd className={v ? "text-gray-900 tabular-nums" : "text-gray-600"}>
                {v ? formatDate(v) : "—"}
              </dd>
            </div>
          );
        })}
      </dl>
      {warnings.length > 0 && (
        <div className="text-xs text-amber-600 mt-1" data-testid="stage-dates-order-warning">
          <p>⚠ 日付の順序が逆です（元の活動の報告日を確認してください）</p>
          <ul className="mt-0.5 flex flex-col gap-1">
            {warnings.map((w) => (
              <li key={`${w.earlier}-${w.later}`}>{w.message}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
