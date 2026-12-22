// マイワーク: 今日のサマリー帯（押すと対応する欄へ移動し、見出しへフォーカス）
import type { MyWorkModel } from "./model";
import { goToHeading } from "./scrollNav";

// targets: 先頭から順に探す見出し id（該当バケットが 0 件で非表示のときは欄の見出しへ）
const CARDS: Array<{ key: keyof MyWorkModel["summary"]; label: string; targets: string[]; tone: string }> = [
  { key: "appointmentsToday", label: "今日のアポ", targets: ["mw-schedule-heading"], tone: "text-blue-700" },
  { key: "overdueTasks", label: "期限切れタスク", targets: ["mw-tasks-overdue-heading", "mw-tasks-heading"], tone: "text-red-700" },
  { key: "todayTasks", label: "今日期限のタスク", targets: ["mw-tasks-today-heading", "mw-tasks-heading"], tone: "text-amber-700" },
  { key: "contractsThisWeek", label: "今週契約予定の商品", targets: ["mw-near-week-heading", "mw-near-heading"], tone: "text-emerald-700" },
  { key: "followWaiting", label: "止まっている案件", targets: ["mw-stalled-heading"], tone: "text-purple-700" },
];

export function SummaryBand({ summary }: { summary: MyWorkModel["summary"] }) {
  return (
    <section aria-labelledby="mw-summary-heading">
      <h2 id="mw-summary-heading" className="mb-2 text-base font-bold text-gray-800">まとめ</h2>
      <div data-testid="mw-summary" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {CARDS.map((c) => (
          <button
            key={c.key}
            type="button"
            data-testid={`mw-summary-${c.key}`}
            onClick={() => goToHeading(c.targets)}
            className="min-w-0 cursor-pointer rounded-xl border border-gray-200 bg-white p-3 text-left shadow-sm transition-colors last:col-span-2 hover:border-blue-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:last:col-span-1"
          >
            <p className="truncate text-xs text-gray-600">{c.label}</p>
            <p className={`mt-1 text-2xl font-bold ${c.tone}`}>
              <span data-testid={`mw-summary-${c.key}-n`}>{summary[c.key]}</span>
              <span className="ml-0.5 text-xs font-medium text-gray-600">件</span>
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}
