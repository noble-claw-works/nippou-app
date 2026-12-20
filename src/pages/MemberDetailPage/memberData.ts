import type { Task } from "../../types/task";
import type { Customer, Opportunity, RenewalCase } from "../../types";
import type { DailyReport } from "../../types/report";
import type { RenewalActivityLog } from "../../types/renewal";
import type { CustomerInteraction } from "../../types/customerInteraction";

// ─── タスク由来ラベル ─────────────────────────────────────────────────────────

export type TaskOrigin = {
  label: string;
  color: string;
};

function getTaskOrigin(scope: Task["scope"]): TaskOrigin {
  switch (scope) {
    case "household":
      return { label: "世帯", color: "bg-blue-100 text-blue-700" };
    case "opportunity":
      return { label: "商談", color: "bg-green-100 text-green-700" };
    case "product":
      return { label: "商品", color: "bg-purple-100 text-purple-700" };
    case "renewal":
      return { label: "更新", color: "bg-orange-100 text-orange-700" };
    default:
      return { label: "その他", color: "bg-gray-100 text-gray-600" };
  }
}

// ─── 活動履歴統合型 ──────────────────────────────────────────────────────────

export type ActivityEntry = {
  id: string;
  at: string; // ISO datetime or YYYY-MM-DD
  label: string; // 種別表示
  body: string; // 内容
  color: string; // バッジ色
};

export type EnrichedTask = Task & { originLabel: string; originColor: string };

// ─── 日付フォーマット ─────────────────────────────────────────────────────────

export function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("ja-JP", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    return iso;
  }
}

// ─── ステータスバッジ ─────────────────────────────────────────────────────────

export const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  active: { label: "有効", color: "bg-green-100 text-green-700" },
  inactive: { label: "無効", color: "bg-red-100 text-red-700" },
  invited: { label: "招待中", color: "bg-yellow-100 text-yellow-700" },
};

/** 担当タスク横断集計: customers / opportunities / renewalCases のタスクから userId 担当分を集める */
export function buildAssignedTasks(
  userId: string,
  customers: Customer[],
  opportunities: Opportunity[],
  renewalCases: RenewalCase[],
): EnrichedTask[] {
  const assignedTasks: EnrichedTask[] = [];

  // 世帯タスク (customers[].tasks)
  for (const c of customers) {
    for (const t of c.tasks ?? []) {
      if (t.ownerId === userId) {
        const origin = getTaskOrigin(t.scope);
        assignedTasks.push({ ...t, originLabel: origin.label, originColor: origin.color });
      }
    }
  }

  // 商談タスク (opportunities[].tasks)
  for (const o of opportunities) {
    for (const t of o.tasks ?? []) {
      if (t.ownerId === userId) {
        const origin = getTaskOrigin(t.scope);
        assignedTasks.push({ ...t, originLabel: origin.label, originColor: origin.color });
      }
    }
  }

  // 更新案件タスク (renewalCases[].tasks)
  for (const r of renewalCases) {
    for (const t of r.tasks ?? []) {
      if (t.ownerId === userId) {
        const origin = getTaskOrigin(t.scope);
        assignedTasks.push({ ...t, originLabel: origin.label, originColor: origin.color });
      }
    }
  }

  // 未完了→完了 の順にソート
  assignedTasks.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    // 同じ完了状態内: 期限日の昇順
    const da = a.dueDate ?? "9999-99-99";
    const db = b.dueDate ?? "9999-99-99";
    return da.localeCompare(db);
  });

  return assignedTasks;
}

/** 活動履歴統合: 更新案件ログ / 世帯対応記録 / 日報（新しい順） */
export function buildActivities(
  userId: string,
  renewalCases: RenewalCase[],
  customerInteractions: CustomerInteraction[],
  reports: DailyReport[],
): ActivityEntry[] {
  const activities: ActivityEntry[] = [];

  // 更新案件の活動ログ
  for (const r of renewalCases) {
    for (const log of r.activityLog ?? []) {
      const l = log as RenewalActivityLog;
      if (l.byUserId === userId) {
        activities.push({
          id: `renewal-${l.id}`,
          at: l.at,
          label: "更新",
          body: l.body,
          color: "bg-orange-100 text-orange-700",
        });
      }
    }
  }

  // 世帯対応記録
  for (const ci of customerInteractions) {
    const c = ci as CustomerInteraction;
    if (c.byUserId === userId) {
      activities.push({
        id: `interaction-${c.id}`,
        at: c.occurredAt,
        label: "対応",
        body: c.summary,
        color: "bg-blue-100 text-blue-700",
      });
    }
  }

  // 日報
  for (const rep of reports) {
    if (rep.userId === userId) {
      activities.push({
        id: `report-${rep.id}`,
        at: rep.date,
        label: "日報",
        body: rep.mainTheme ? `日報: ${rep.mainTheme}` : `日報 (${rep.date})`,
        color: "bg-gray-100 text-gray-600",
      });
    }
  }

  // 新しい順にソート
  activities.sort((a, b) => b.at.localeCompare(a.at));

  return activities;
}
