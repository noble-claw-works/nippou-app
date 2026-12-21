// マイワーク: 今日のサマリー帯（押すと該当ブロックへスクロール）
import type { MyWorkModel } from "./model";

const CARDS: Array<{ key: keyof MyWorkModel["summary"]; label: string; target: string; tone: string }> = [
  { key: "appointmentsToday", label: "今日のアポ", target: "mw-schedule", tone: "text-blue-700" },
  { key: "overdueTasks", label: "期限切れタスク", target: "mw-tasks", tone: "text-red-600" },
  { key: "todayTasks", label: "今日期限のタスク", target: "mw-tasks", tone: "text-amber-600" },
  { key: "contractsThisWeek", label: "今週契約予定の商品", target: "mw-near", tone: "text-emerald-700" },
  { key: "followWaiting", label: "フォロー待ち案件", target: "mw-stalled", tone: "text-purple-700" },
];

export function SummaryBand({ summary }: { summary: MyWorkModel["summary"] }) {
  const go = (id: string) => document.getElementById(id)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  return (
    <div data-testid="mw-summary" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {CARDS.map((c) => (
        <button
          key={c.key}
          type="button"
          data-testid={`mw-summary-${c.key}`}
          onClick={() => go(c.target)}
          className="min-w-0 rounded-xl border border-gray-200 bg-white p-3 text-left shadow-sm transition-colors hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          <p className="truncate text-xs text-gray-500">{c.label}</p>
          <p className={`mt-1 text-2xl font-bold ${c.tone}`}>
            <span data-testid={`mw-summary-${c.key}-n`}>{summary[c.key]}</span>
            <span className="ml-0.5 text-xs font-medium text-gray-400">件</span>
          </p>
        </button>
      ))}
    </div>
  );
}
