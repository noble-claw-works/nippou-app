// マイワーク: やること（期限切れ／今日／今週／それ以降）。チェックで完了（既存の toggleOppTaskDone と同期）
import { Link } from "react-router-dom";
import { mdWithWeekday } from "../../utils/myWorkDates";
import { TASK_BUCKETS, TASK_BUCKET_LABELS, type MyTaskRow, type TaskBucket } from "./model";
import { EmptyNote, MyWorkBlock } from "./MyWorkBlock";

const HEAD_TONE: Record<TaskBucket, string> = {
  overdue: "text-red-600",
  today: "text-amber-700",
  week: "text-blue-700",
  later: "text-gray-600",
};

function TaskItem({ r, bucket, onDone }: { r: MyTaskRow; bucket: TaskBucket; onDone: (r: MyTaskRow) => void }) {
  return (
    <li data-testid="mw-task" data-kind={r.kind} className="flex items-start gap-2 border-b border-gray-100 py-2 last:border-b-0">
      <input
        type="checkbox"
        aria-label={`${r.title} を完了にする`}
        checked={false}
        onChange={() => onDone(r)}
        className="mt-1 h-4 w-4 flex-shrink-0 cursor-pointer accent-blue-600"
      />
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm text-gray-800">{r.title}</p>
        <p className="mt-0.5 break-words text-xs text-gray-600">
          {r.kind === "product" && (
            <span className="mr-1 rounded bg-emerald-50 px-1 py-0.5 text-[10px] font-semibold text-emerald-700">商品</span>
          )}
          <Link to={`/opportunities/${r.oppId}`} className="text-blue-600 hover:underline">
            {r.householdName ? `${r.householdName}｜` : ""}{r.oppTitle}
          </Link>
          {r.productName ? ` ／ ${r.productName}` : ""}
        </p>
      </div>
      {r.dueDate && (
        <span className={`flex-shrink-0 text-xs ${bucket === "overdue" ? "font-semibold text-red-600" : "text-gray-600"}`}>
          {mdWithWeekday(r.dueDate)}
        </span>
      )}
    </li>
  );
}

export function TaskBlock({ tasks, onDone }: { tasks: Record<TaskBucket, MyTaskRow[]>; onDone: (r: MyTaskRow) => void }) {
  const total = TASK_BUCKETS.reduce((s, b) => s + tasks[b].length, 0);
  return (
    <MyWorkBlock id="mw-tasks" title="✅ やること" count={total}>
      {total === 0 && <EmptyNote>やることはありません</EmptyNote>}
      {TASK_BUCKETS.map((b) =>
        tasks[b].length === 0 ? null : (
          <div key={b} data-testid={`mw-tasks-${b}`} className="mb-3 last:mb-0">
            <h3 id={`mw-tasks-${b}-heading`} tabIndex={-1} className={`mb-1 rounded text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${HEAD_TONE[b]}`}>
              {TASK_BUCKET_LABELS[b]}（{tasks[b].length}）
            </h3>
            <ul>{tasks[b].map((r) => <TaskItem key={r.key} r={r} bucket={b} onDone={onDone} />)}</ul>
          </div>
        ),
      )}
    </MyWorkBlock>
  );
}
