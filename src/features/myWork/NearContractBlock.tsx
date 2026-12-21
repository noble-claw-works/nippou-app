// マイワーク: 契約が近い商品（契約予定日が今日〜14日以内。商品単位の日付）
import { Link } from "react-router-dom";
import { CONFIDENCE_LABELS } from "../../utils/householdBatchEntry";
import { mdWithWeekday } from "../../utils/myWorkDates";
import { NEAR_CONTRACT_DAYS, type NearContractRow } from "./model";
import { EmptyNote, MyWorkBlock } from "./MyWorkBlock";

export function NearContractBlock({ rows }: { rows: NearContractRow[] }) {
  return (
    <MyWorkBlock id="mw-near" title="🤝 契約が近い商品" count={rows.length}>
      <p className="-mt-2 mb-2 text-[11px] text-gray-400">契約予定日が今日〜{NEAR_CONTRACT_DAYS}日以内の商品</p>
      {rows.length === 0 ? (
        <EmptyNote>契約が近い商品はありません</EmptyNote>
      ) : (
        <ul>
          {rows.map((r) => (
            <li key={r.key} data-testid="mw-near-row" className="border-b border-gray-100 py-2 last:border-b-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="break-words text-sm font-medium text-gray-800">{r.productName}</span>
                {r.inThisWeek && <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">今週</span>}
                <span className="ml-auto text-xs font-semibold text-gray-700">
                  {mdWithWeekday(r.date)}（{r.daysLeft === 0 ? "今日" : `あと${r.daysLeft}日`}）
                </span>
              </div>
              <Link to={`/opportunities/${r.oppId}`} className="mt-0.5 block break-words text-xs text-blue-600 hover:underline">
                {r.householdName}｜{r.oppTitle}
              </Link>
              <p className="mt-0.5 text-xs text-gray-500">
                月額 ¥{r.monthlyPremium.toLocaleString("ja-JP")}｜確度 {r.confidence ? CONFIDENCE_LABELS[r.confidence] : "未設定"}｜残タスク{" "}
                {r.tasksTotal === 0 ? "なし" : `${r.tasksOpen}/${r.tasksTotal}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </MyWorkBlock>
  );
}
