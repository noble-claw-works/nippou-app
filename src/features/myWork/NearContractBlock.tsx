// マイワーク: 契約が近い商品（契約予定日が今日〜14日以内。商品単位の日付）。「今週」「来週以降」の小見出しで分ける
import { Link } from "react-router-dom";
import { CONFIDENCE_LABELS } from "../../utils/householdBatchEntry";
import { mdWithWeekday } from "../../utils/myWorkDates";
import { NEAR_CONTRACT_DAYS, splitNearContract, type NearContractRow } from "./model";
import { EmptyNote, MyWorkBlock } from "./MyWorkBlock";

function Row({ r }: { r: NearContractRow }) {
  return (
    <li data-testid="mw-near-row" className="border-b border-gray-100 py-2 last:border-b-0">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="break-words text-sm font-medium text-gray-800">{r.productName}</span>
        <span className="ml-auto text-xs font-semibold text-gray-700">
          {mdWithWeekday(r.date)}（{r.daysLeft === 0 ? "今日" : `あと${r.daysLeft}日`}）
        </span>
      </div>
      <Link to={`/opportunities/${r.oppId}`} className="mt-0.5 block break-words text-xs text-blue-600 hover:underline">
        {r.householdName}｜{r.oppTitle}
      </Link>
      <p className="mt-0.5 text-xs text-gray-600">
        月額 ¥{r.monthlyPremium.toLocaleString("ja-JP")}｜確度 {r.confidence ? CONFIDENCE_LABELS[r.confidence] : "未設定"}｜残タスク{" "}
        {r.tasksTotal === 0 ? "なし" : `${r.tasksOpen}/${r.tasksTotal}`}
      </p>
    </li>
  );
}

function Group({ id, title, rows, empty }: { id: string; title: string; rows: NearContractRow[]; empty: string }) {
  return (
    <div data-testid={id} className="mb-3 last:mb-0">
      <h3
        id={`${id}-heading`}
        tabIndex={-1}
        className="mb-1 flex scroll-mt-4 items-center gap-2 rounded text-xs font-bold text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        {title}
        <span data-testid={`${id}-count`} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">{rows.length}件</span>
      </h3>
      {rows.length === 0 ? <EmptyNote>{empty}</EmptyNote> : <ul>{rows.map((r) => <Row key={r.key} r={r} />)}</ul>}
    </div>
  );
}

export function NearContractBlock({ rows }: { rows: NearContractRow[] }) {
  const { thisWeek, later } = splitNearContract(rows);
  return (
    <MyWorkBlock id="mw-near" title="🤝 契約が近い商品" count={rows.length}>
      <p className="-mt-2 mb-2 text-[11px] text-gray-600">契約予定日が今日から{NEAR_CONTRACT_DAYS}日以内の商品（今週と来週以降に分けて表示）</p>
      {rows.length === 0 ? (
        <EmptyNote>契約が近い商品はありません</EmptyNote>
      ) : (
        <>
          <Group id="mw-near-week" title="今週" rows={thisWeek} empty="今週の契約予定はありません" />
          <Group id="mw-near-later" title={`来週以降（${NEAR_CONTRACT_DAYS}日以内）`} rows={later} empty="来週以降の契約予定はありません" />
        </>
      )}
    </MyWorkBlock>
  );
}
