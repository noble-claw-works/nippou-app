// =====================================================
// myWork/model.ts — マイワーク画面の集計（純関数）
//  today(YYYY-MM-DD) と now(HH:mm) を引数に取る。画面と同じ opportunities をそのまま読む
// =====================================================
import type { ConfidenceUnified, Opportunity, Task } from "../../types";
import type { MyAppointment } from "../../types/myWork";
import { productDate } from "../../utils/productDates";
import { addDaysStr, diffDays, weekEnd } from "../../utils/myWorkDates";

export const STALL_DAYS = 14; // 動きが止まっている判定日数
export const NEAR_CONTRACT_DAYS = 14; // 契約が近い商品の範囲（今日〜14日）

export type TaskBucket = "overdue" | "today" | "week" | "later";
export const TASK_BUCKETS: TaskBucket[] = ["overdue", "today", "week", "later"];
export const TASK_BUCKET_LABELS: Record<TaskBucket, string> = {
  overdue: "期限切れ",
  today: "今日",
  week: "今週",
  later: "それ以降",
};

export interface MyTaskRow {
  key: string;
  oppId: string;
  taskId: string;
  title: string;
  dueDate?: string;
  priority: Task["priority"];
  kind: "opportunity" | "product";
  oppTitle: string;
  householdName: string;
  productName?: string;
}

export interface StalledRow {
  oppId: string;
  title: string;
  householdName: string;
  nextAction?: string;
  nextActionDate?: string;
  idleDays: number;
  reasons: Array<"no_next_action" | "idle" | "next_action_overdue">;
}

export interface NearContractRow {
  key: string;
  oppId: string;
  oppTitle: string;
  householdName: string;
  productName: string;
  date: string;
  daysLeft: number;
  inThisWeek: boolean;
  monthlyPremium: number;
  confidence?: ConfidenceUnified;
  tasksOpen: number;
  tasksTotal: number;
}

export interface ScheduleRow extends MyAppointment {
  past: boolean;
  oppTitle?: string;
}

export interface MyWorkModel {
  schedule: { today: ScheduleRow[]; tomorrow: ScheduleRow[] };
  tasks: Record<TaskBucket, MyTaskRow[]>;
  stalled: StalledRow[];
  nearContract: NearContractRow[];
  summary: {
    appointmentsToday: number;
    overdueTasks: number;
    todayTasks: number;
    contractsThisWeek: number;
    followWaiting: number;
  };
}

export interface MyWorkInput {
  userId: string;
  today: string;
  now: string; // HH:mm
  opportunities: Opportunity[];
  appointments: MyAppointment[];
  householdNames: Record<string, string>;
}

export function taskBucket(dueDate: string | undefined, today: string): TaskBucket {
  if (!dueDate) return "later";
  if (dueDate < today) return "overdue";
  if (dueDate === today) return "today";
  return dueDate <= weekEnd(today) ? "week" : "later";
}

const isOpen = (o: Opportunity) => o.status === "open";
const mine = (o: Opportunity, uid: string) => o.ownerId === uid;

function buildTasks(input: MyWorkInput): Record<TaskBucket, MyTaskRow[]> {
  const { userId, today, opportunities, householdNames } = input;
  const out: Record<TaskBucket, MyTaskRow[]> = { overdue: [], today: [], week: [], later: [] };
  for (const o of opportunities) {
    if (!mine(o, userId) || !isOpen(o)) continue;
    for (const t of o.tasks ?? []) {
      if (t.done) continue;
      if ((t.ownerId ?? o.ownerId) !== userId) continue;
      if (t.scope === "household") continue; // 案件に紐づかないものは対象外
      const pp = t.scope === "product"
        ? o.proposalProducts.find((p) => p.id === t.productId)
        : undefined;
      out[taskBucket(t.dueDate, today)].push({
        key: `${o.id}:${t.id}`,
        oppId: o.id,
        taskId: t.id,
        title: t.title,
        dueDate: t.dueDate,
        priority: t.priority,
        kind: t.scope === "product" ? "product" : "opportunity",
        oppTitle: o.title,
        householdName: householdNames[o.householdId] ?? "",
        ...(pp ? { productName: pp.productName } : {}),
      });
    }
  }
  for (const b of TASK_BUCKETS) {
    out[b].sort((a, c) => (a.dueDate ?? "9999").localeCompare(c.dueDate ?? "9999") || a.key.localeCompare(c.key));
  }
  return out;
}

export function buildStalled(input: MyWorkInput): StalledRow[] {
  const { userId, today, opportunities, householdNames } = input;
  const rows: StalledRow[] = [];
  for (const o of opportunities) {
    if (!mine(o, userId) || !isOpen(o)) continue;
    const idle = diffDays(today, o.updatedAt.slice(0, 10));
    const reasons: StalledRow["reasons"] = [];
    if (!o.nextActionDate) reasons.push("no_next_action");
    if (idle >= STALL_DAYS) reasons.push("idle");
    if (o.nextActionDate && diffDays(today, o.nextActionDate) >= STALL_DAYS) reasons.push("next_action_overdue");
    if (reasons.length === 0) continue;
    rows.push({
      oppId: o.id,
      title: o.title,
      householdName: householdNames[o.householdId] ?? "",
      nextAction: o.nextAction,
      nextActionDate: o.nextActionDate,
      idleDays: idle,
      reasons,
    });
  }
  return rows.sort((a, b) => b.idleDays - a.idleDays || a.oppId.localeCompare(b.oppId));
}

export function buildNearContract(input: MyWorkInput): NearContractRow[] {
  const { userId, today, opportunities, householdNames } = input;
  const limit = addDaysStr(today, NEAR_CONTRACT_DAYS);
  const wkEnd = weekEnd(today);
  const rows: NearContractRow[] = [];
  for (const o of opportunities) {
    if (!mine(o, userId) || !isOpen(o)) continue;
    for (const pp of o.proposalProducts) {
      if (pp.stage === "lost") continue;
      const date = productDate(pp, "applicationDate");
      if (!date || date < today || date > limit) continue;
      const pts = (o.tasks ?? []).filter((t) => t.scope === "product" && t.productId === pp.id);
      rows.push({
        key: `${o.id}:${pp.id}`,
        oppId: o.id,
        oppTitle: o.title,
        householdName: householdNames[o.householdId] ?? "",
        productName: pp.productName,
        date,
        daysLeft: diffDays(date, today),
        inThisWeek: date <= wkEnd,
        monthlyPremium: pp.monthlyPremium,
        confidence: o.confidence,
        tasksOpen: pts.filter((t) => !t.done).length,
        tasksTotal: pts.length,
      });
    }
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}

/** 契約が近い商品を「今週」「来週以降（14日以内）」に分ける。カード件数・小見出し件数の唯一の数え方 */
export function splitNearContract(rows: NearContractRow[]): { thisWeek: NearContractRow[]; later: NearContractRow[] } {
  return { thisWeek: rows.filter((r) => r.inThisWeek), later: rows.filter((r) => !r.inThisWeek) };
}

function buildSchedule(input: MyWorkInput): MyWorkModel["schedule"] {
  const { userId, today, now, appointments, opportunities } = input;
  const tomorrow = addDaysStr(today, 1);
  const titleOf = (id?: string) => opportunities.find((o) => o.id === id)?.title;
  const rows = appointments
    .filter((a) => a.ownerId === userId && (a.date === today || a.date === tomorrow))
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime) || a.id.localeCompare(b.id))
    .map<ScheduleRow>((a) => ({
      ...a,
      past: a.date < today || (a.date === today && a.endTime <= now),
      oppTitle: titleOf(a.opportunityId),
    }));
  return { today: rows.filter((r) => r.date === today), tomorrow: rows.filter((r) => r.date === tomorrow) };
}

export function buildMyWork(input: MyWorkInput): MyWorkModel {
  const tasks = buildTasks(input);
  const stalled = buildStalled(input);
  const nearContract = buildNearContract(input);
  const schedule = buildSchedule(input);
  return {
    schedule,
    tasks,
    stalled,
    nearContract,
    summary: {
      appointmentsToday: schedule.today.length,
      overdueTasks: tasks.overdue.length,
      todayTasks: tasks.today.length,
      contractsThisWeek: splitNearContract(nearContract).thisWeek.length,
      followWaiting: stalled.length,
    },
  };
}
