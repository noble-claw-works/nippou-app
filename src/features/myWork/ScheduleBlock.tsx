// マイワーク: 今日・明日の予定（タイムライン）
import { Link } from "react-router-dom";
import { APPOINTMENT_KIND_LABELS } from "../../types/myWork";
import { mdWithWeekday } from "../../utils/myWorkDates";
import type { ScheduleRow } from "./model";
import { EmptyNote, MyWorkBlock } from "./MyWorkBlock";

function Row({ r }: { r: ScheduleRow }) {
  return (
    <li data-testid="mw-appt" data-past={r.past ? "true" : undefined} className={`flex gap-3 border-l-2 py-2 pl-3 ${r.past ? "border-gray-300 bg-gray-50" : "border-blue-400"}`}>
      <div className={`w-12 flex-shrink-0 text-sm font-semibold ${r.past ? "text-gray-600" : "text-gray-800"}`}>
        {r.startTime}
        <div className="text-[10px] font-normal text-gray-600">〜{r.endTime}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${r.past ? "bg-gray-200 text-gray-700" : "bg-blue-50 text-blue-700"}`}>{APPOINTMENT_KIND_LABELS[r.kind]}</span>
          <span className={`break-words text-sm font-medium ${r.past ? "text-gray-600" : "text-gray-800"}`}>{r.householdName}</span>
          {r.past && <span className="rounded border border-gray-400 px-1 text-[10px] font-semibold text-gray-700">終了</span>}
        </div>
        <p className="mt-0.5 break-words text-xs text-gray-600">{r.online ? "💻 オンライン" : `📍 ${r.place ?? "場所未設定"}`}</p>
        {r.opportunityId && (
          <Link to={`/opportunities/${r.opportunityId}`} className="mt-0.5 block break-words text-xs text-blue-600 hover:underline">
            案件: {r.oppTitle ?? r.opportunityId}
          </Link>
        )}
      </div>
    </li>
  );
}

function Day({ label, rows, empty }: { label: string; rows: ScheduleRow[]; empty: string }) {
  return (
    <div className="mb-3 last:mb-0">
      <h3 className="mb-1 text-xs font-semibold text-gray-600">{label}</h3>
      {rows.length === 0 ? <EmptyNote>{empty}</EmptyNote> : <ul>{rows.map((r) => <Row key={r.id} r={r} />)}</ul>}
    </div>
  );
}

export function ScheduleBlock({ today, tomorrow, todayStr, tomorrowStr }: {
  today: ScheduleRow[];
  tomorrow: ScheduleRow[];
  todayStr: string;
  tomorrowStr: string;
}) {
  return (
    <MyWorkBlock id="mw-schedule" title="📅 今日・明日の予定" count={today.length + tomorrow.length}>
      <Day label={`今日 ${mdWithWeekday(todayStr)}`} rows={today} empty="今日の予定はありません" />
      <Day label={`明日 ${mdWithWeekday(tomorrowStr)}`} rows={tomorrow} empty="明日の予定はありません" />
    </MyWorkBlock>
  );
}
