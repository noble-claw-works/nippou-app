// ActiveOpportunityNotice — 新規案件作成時の「この世帯には進行中の案件があります」案内（非ブロッキング）(#305 e)
import { Link } from "react-router-dom";
import { useAppStore } from "../../store";
import { findActiveOpportunityHints, type DraftHintInput } from "../../utils/activeOpportunityHint";
import { STAGE_META } from "./stageMeta";

interface Props {
  householdId: string | undefined;
  draft?: DraftHintInput;
  /** モーダルから使う場合、導線クリックで閉じる */
  onNavigate?: () => void;
}

export function ActiveOpportunityNotice({ householdId, draft, onNavigate }: Props) {
  const opportunities = useAppStore((s) => s.opportunities);
  const hints = findActiveOpportunityHints(opportunities, householdId, draft);
  if (hints.length === 0) return null;
  return (
    <div role="note" data-testid="active-opp-notice" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
      <p className="font-medium text-amber-800">この世帯には進行中の案件があります</p>
      <p className="text-xs text-amber-700 mt-0.5">
        既存案件の進捗なら、新規作成せず下の導線から報告・更新してください（作成も続けられます）。
      </p>
      <ul className="mt-2 space-y-1.5">
        {hints.map(({ opp, stage, highlight }) => (
          <li
            key={opp.id}
            data-highlight={highlight ? "true" : undefined}
            className={`flex flex-wrap items-center gap-2 rounded px-2 py-1 ${highlight ? "bg-amber-100 ring-1 ring-amber-400" : "bg-white"}`}
          >
            <span className="font-medium text-gray-800">{opp.title}</span>
            <span className="text-xs text-gray-600">{STAGE_META[stage]?.label ?? stage}</span>
            {highlight && <span className="text-xs font-semibold text-amber-800">同じ対象者・保険会社の商品あり</span>}
            <span className="ml-auto flex gap-2 text-xs">
              <Link to={`/opportunities/${opp.id}/report`} onClick={onNavigate} className="text-blue-600 underline">
                進捗を報告する
              </Link>
              <Link to={`/opportunities/${opp.id}`} onClick={onNavigate} className="text-blue-600 underline">
                ステージを変更
              </Link>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
