// マイワーク: 動きが止まっている案件
import { Link } from "react-router-dom";
import { STALL_DAYS, type StalledRow } from "./model";
import { EmptyNote, MyWorkBlock } from "./MyWorkBlock";

const REASON: Record<StalledRow["reasons"][number], string> = {
  no_next_action: "次アクション未設定",
  idle: `${STALL_DAYS}日以上更新なし`,
  next_action_overdue: `次アクション日から${STALL_DAYS}日以上経過`,
};

export function StalledBlock({ rows }: { rows: StalledRow[] }) {
  return (
    <MyWorkBlock id="mw-stalled" title="⏸ 動きが止まっている案件" count={rows.length}>
      {rows.length === 0 ? (
        <EmptyNote>止まっている案件はありません</EmptyNote>
      ) : (
        <ul>
          {rows.map((r) => (
            <li key={r.oppId} data-testid="mw-stalled-row" className="border-b border-gray-100 py-2 last:border-b-0">
              <Link to={`/opportunities/${r.oppId}`} className="break-words text-sm font-medium text-blue-600 hover:underline">
                {r.title}
              </Link>
              <p className="mt-0.5 break-words text-xs text-gray-500">
                {r.householdName}｜最終更新から{r.idleDays}日
                {r.nextActionDate ? `｜次アクション ${r.nextActionDate}${r.nextAction ? ` ${r.nextAction}` : ""}` : ""}
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                {r.reasons.map((x) => (
                  <span key={x} className="rounded bg-purple-50 px-1.5 py-0.5 text-[11px] font-semibold text-purple-700">{REASON[x]}</span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </MyWorkBlock>
  );
}
