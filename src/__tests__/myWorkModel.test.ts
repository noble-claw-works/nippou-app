// マイワーク: 集計ロジック（今日=2026-12-21 月曜に固定）
import { describe, it, expect } from "vitest";
import type { Opportunity } from "../types";
import { buildMyWorkAppointments } from "../data/seed/my-work-appointments";
import { buildMyWork, taskBucket } from "../features/myWork/model";
import { weekEnd } from "../utils/myWorkDates";

const TODAY = "2026-12-21";
const NAMES = { hh1: "山田家" };

const t = (id: string, due: string | undefined, extra: Record<string, unknown> = {}) => ({
  id, title: id, done: false, dueDate: due, priority: "medium", rolledOver: false,
  scope: "opportunity", createdAt: "2026-12-01T00:00:00", ...extra,
});
const opp = (id: string, extra: Record<string, unknown> = {}): Opportunity =>
  ({
    id, householdId: "hh1", ownerId: "u1", title: id, status: "open", stage: "proposed",
    updatedAt: "2026-12-20T10:00:00", nextActionDate: "2026-12-25", proposalProducts: [], tasks: [],
    ...extra,
  }) as unknown as Opportunity;
const pp = (id: string, date: string | undefined, extra: Record<string, unknown> = {}) => ({
  id, productName: "商品" + id, monthlyPremium: 10000,
  ...(date ? { milestones: { applicationDate: date } } : {}), ...extra,
});
const run = (opps: Opportunity[], userId = "u1", now = "12:00") =>
  buildMyWork({ userId, today: TODAY, now, opportunities: opps, appointments: buildMyWorkAppointments(TODAY), householdNames: NAMES });

describe("taskBucket（期限の振り分け）", () => {
  it("期限切れ・今日・今週(〜日曜)・それ以降・期限なし", () => {
    expect(weekEnd(TODAY)).toBe("2026-12-27");
    expect(taskBucket("2026-12-20", TODAY)).toBe("overdue");
    expect(taskBucket("2026-12-21", TODAY)).toBe("today");
    expect(taskBucket("2026-12-22", TODAY)).toBe("week");
    expect(taskBucket("2026-12-27", TODAY)).toBe("week");
    expect(taskBucket("2026-12-28", TODAY)).toBe("later");
    expect(taskBucket(undefined, TODAY)).toBe("later");
  });
});

describe("buildMyWork", () => {
  const opps = [
    opp("o1", {
      tasks: [
        t("a", "2026-12-19"), t("b", "2026-12-21"), t("c", "2026-12-24"), t("d", "2027-01-05"),
        t("e", "2026-12-21", { scope: "product", productId: "p1" }), t("f", "2026-12-21", { done: true }),
        t("g", "2026-12-21", { ownerId: "u2" }),
      ],
      proposalProducts: [pp("p1", "2026-12-24"), pp("p2", "2027-01-04"), pp("p3", "2027-01-05"), pp("p4", "2026-12-20"), pp("p5", "2026-12-23", { stage: "lost" })],
    }),
    opp("o2", { ownerId: "u2", tasks: [t("x", "2026-12-19")] }),
    opp("o3", { status: "won", tasks: [t("y", "2026-12-19")] }),
  ];

  it("タスクを期限で分ける。完了済み・他人・終了案件は除外。商品タスクも入る", () => {
    const m = run(opps);
    expect(m.tasks.overdue.map((r) => r.taskId)).toEqual(["a"]);
    expect(m.tasks.today.map((r) => r.taskId)).toEqual(["b", "e"]);
    expect(m.tasks.week.map((r) => r.taskId)).toEqual(["c"]);
    expect(m.tasks.later.map((r) => r.taskId)).toEqual(["d"]);
    const prod = m.tasks.today.find((r) => r.taskId === "e")!;
    expect(prod.kind).toBe("product");
    expect(prod.productName).toBe("商品p1");
    expect(prod.householdName).toBe("山田家");
  });

  it("契約が近い商品は今日〜14日以内だけ（過去・15日以降・失注は除く）", () => {
    const m = run(opps);
    expect(m.nearContract.map((r) => r.key)).toEqual(["o1:p1", "o1:p2"]);
    expect(m.nearContract[0].inThisWeek).toBe(true);
    expect(m.nearContract[1].inThisWeek).toBe(false);
    expect(m.nearContract[1].daysLeft).toBe(14);
    // 残タスク n/m（商品タスク e が p1 に紐づき未完）
    expect(m.nearContract[0].tasksOpen).toBe(1);
    expect(m.nearContract[0].tasksTotal).toBe(1);
  });

  it("止まっている案件: 次アクション無し／14日以上更新なし／次アクション日から14日以上。進行中のみ", () => {
    const m = run([
      opp("ok"),
      opp("noNext", { nextActionDate: undefined }),
      opp("idle", { updatedAt: "2026-12-07T09:00:00" }),
      opp("idle13", { updatedAt: "2026-12-08T09:00:00" }),
      opp("naOverdue", { nextActionDate: "2026-12-07" }),
      opp("naOverdue13", { nextActionDate: "2026-12-08" }),
      opp("won", { status: "won", nextActionDate: undefined }),
    ]);
    expect(m.stalled.map((r) => r.oppId).sort()).toEqual(["idle", "naOverdue", "noNext"]);
    expect(m.stalled.find((r) => r.oppId === "noNext")!.reasons).toEqual(["no_next_action"]);
    expect(m.stalled.find((r) => r.oppId === "idle")!.idleDays).toBe(14);
  });

  it("サマリーの件数は各ブロックの件数と一致する", () => {
    const m = run(opps);
    expect(m.summary).toEqual({
      appointmentsToday: m.schedule.today.length,
      overdueTasks: m.tasks.overdue.length,
      todayTasks: m.tasks.today.length,
      contractsThisWeek: m.nearContract.filter((r) => r.inThisWeek).length,
      followWaiting: m.stalled.length,
    });
  });

  it("予定: 今日・明日だけ。過ぎた予定は past。ユーザーを変えると中身が変わる", () => {
    const m = run([], "u1", "13:00");
    expect(m.schedule.today).toHaveLength(4);
    expect(m.schedule.tomorrow).toHaveLength(3);
    expect(m.schedule.today.map((r) => r.past)).toEqual([true, true, false, false]);
    const m2 = run([], "u2");
    expect(m2.schedule.today.map((r) => r.householdName)).not.toEqual(m.schedule.today.map((r) => r.householdName));
  });

  it("全ユーザー u1〜u11 に最低限の予定がある", () => {
    for (let i = 1; i <= 11; i++) {
      const m = run([], "u" + i);
      expect(m.schedule.today.length + m.schedule.tomorrow.length).toBeGreaterThan(0);
    }
  });

  it("ユーザーを切り替えるとタスクも変わる", () => {
    expect(run(opps, "u1").tasks.overdue).toHaveLength(1);
    expect(run(opps, "u2").tasks.overdue.map((r) => r.taskId)).toEqual(["x"]);
    expect(run(opps, "u3").tasks.overdue).toHaveLength(0);
  });
});
