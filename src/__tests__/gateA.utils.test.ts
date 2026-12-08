// gateA.utils.test.ts — ゲートA 修正の純関数（S4 時刻表示・D-1 商談日検証・D-2・F-4・項目9・日報永続化）
import { describe, it, expect, beforeEach } from "vitest";
import { formatActivityWhen, collectOpportunityActivities } from "../utils/opportunityActivities";
import { validateConsultDate, draftMilestones, mergePendingProduct } from "../pages/NewOpportunityPage/newOpportunityDraft";
import { selectUnreportedOpportunities, searchOpportunities } from "../utils/unreportedOpportunities";
import { findSameNameHouseholds } from "../utils/sameNameHousehold";
import { loadPersistedReports, persistReports, REPORTS_STORAGE_KEY } from "../store/_internal/reportsPersist";
import type { DailyReport, Opportunity, ProposalProduct } from "../types";

describe("S4 活動履歴の日時表示", () => {
  it("時刻未入力は日付のみ、時刻ありは日付＋時刻", () => {
    expect(formatActivityWhen({ date: "2026-05-12", startTime: "09:00", endTime: "09:30", timeUnspecified: true })).toBe("2026/05/12");
    expect(formatActivityWhen({ date: "2026-05-12", startTime: "14:00", endTime: "15:00" })).toBe("2026/05/12 14:00–15:00");
    expect(formatActivityWhen({ date: "2026-05-12", startTime: "14:00", endTime: "14:00" })).toBe("2026/05/12 14:00");
  });
  it("活動は日報の日付付きで、日付の新しい順", () => {
    const reports = [
      { date: "2026-04-06", blocks: [{ opportunityId: "o1", startTime: "10:00" }] },
      { date: "2026-05-12", blocks: [{ opportunityId: "o1", startTime: "09:00" }, { opportunityId: "o2", startTime: "09:00" }] },
    ] as never;
    expect(collectOpportunityActivities(reports, "o1").map((a) => a.date)).toEqual(["2026-05-12", "2026-04-06"]);
    expect(collectOpportunityActivities(reports, undefined)).toEqual([]);
  });
});

describe("D-1 商談日の検証", () => {
  const today = "2026-12-01";
  it("必須・未来日不可・過去日可", () => {
    expect(validateConsultDate({ consultDate: "", stage: "first_consult", milestones: {} }, today)).toMatch(/商談日/);
    expect(validateConsultDate({ consultDate: "2026-12-02", stage: "first_consult", milestones: {} }, today)).toMatch(/未来/);
    expect(validateConsultDate({ consultDate: "2026-04-06", stage: "first_consult", milestones: {} }, today)).toBeNull();
  });
  it("前段の日付 ≤ 商談日（到達ステージ日）", () => {
    expect(validateConsultDate({ consultDate: "2026-05-12", stage: "proposed", milestones: { firstConsultDate: "2026-04-06" } }, today)).toBeNull();
    expect(validateConsultDate({ consultDate: "2026-04-01", stage: "proposed", milestones: { firstConsultDate: "2026-04-06" } }, today)).not.toBeNull();
  });
  it("商談日は初期ステージの到達日に入る", () => {
    expect(draftMilestones({ consultDate: "2026-04-06", stage: "first_consult", milestones: {} })).toEqual({ firstConsultDate: "2026-04-06" });
    expect(draftMilestones({ consultDate: "2026-05-12", stage: "proposed", milestones: { firstConsultDate: "2026-04-06" } }))
      .toEqual({ firstConsultDate: "2026-04-06", lifePlanDate: "2026-05-12", proposalDate: "2026-05-12" }); // W7: 前段は商談日が既定
  });
});

describe("D-2 未保存の提案商品", () => {
  const p = (id: string, name: string) => ({ id, productName: name }) as ProposalProduct;
  it("add は末尾追加、編集は同 id を置換", () => {
    expect(mergePendingProduct([p("a", "A")], "add", p("b", "B")).map((x) => x.id)).toEqual(["a", "b"]);
    expect(mergePendingProduct([p("a", "A"), p("b", "B")], "a", p("a", "A2")).map((x) => x.productName)).toEqual(["A2", "B"]);
  });
});

describe("F-4 商談報告まだですか？の対象", () => {
  const o = (id: string, extra: Partial<Opportunity> = {}) =>
    ({ id, title: "案件" + id, ownerId: "u1", status: "open", updatedAt: "2026-11-0" + id, ...extra }) as Opportunity;
  it("担当の進行中案件を全件（3件で切らない）・更新の新しい順、今日報告済み/他担当/クローズは除外", () => {
    const list = [o("1"), o("2"), o("3"), o("4"), o("5"), o("6", { ownerId: "u2" }), o("7", { status: "won" as never })];
    const res = selectUnreportedOpportunities(list, [{ reportDate: "2026-12-01", userId: "u1", opportunityId: "2" }], "u1", "2026-12-01");
    expect(res.map((x) => x.id)).toEqual(["5", "4", "3", "1"]);
  });
  it("案件名で検索できる", () => {
    const list = [o("1", { title: "柳川家 医療" }), o("2", { title: "渥美家 終身" })];
    expect(searchOpportunities(list, "柳川").map((x) => x.id)).toEqual(["1"]);
    expect(searchOpportunities(list, " ")).toEqual([]);
  });
});

describe("項目9 同じ名前の世帯", () => {
  const customers = [{ id: "h1", name: "柳川家" }, { id: "h2", name: "渥美家" }];
  const persons = [{ householdId: "h2", name: "渥美 伸子", relation: "spouse" as const }, { householdId: "h2", name: "渥美 一郎", relation: "head" as const }];
  it("世帯名一致（空白無視）・世帯主氏名一致で候補を返す", () => {
    expect(findSameNameHouseholds(customers, persons, { name: "柳川 家", headName: "" }).map((h) => h.household.id)).toEqual(["h1"]);
    const byHead = findSameNameHouseholds(customers, persons, { name: "別家", headName: "渥美　一郎" });
    expect(byHead).toEqual([{ household: customers[1], headName: "渥美 一郎", matchedBy: "head" }]);
    expect(findSameNameHouseholds(customers, persons, { name: "新家", headName: "新 太郎" })).toEqual([]);
  });
});

describe("指摘A 日報の永続化", () => {
  beforeEach(() => window.localStorage.clear());
  const seed = [{ id: "r1", date: "2026-11-01", blocks: [] }, { id: "r2", date: "2026-11-02", blocks: [] }] as unknown as DailyReport[];
  it("seed と同一参照は保存しない・変更/追加分のみ保存し、読込で id マージ", () => {
    persistReports(seed, seed);
    expect(window.localStorage.getItem(REPORTS_STORAGE_KEY)).toBeNull();
    const changed = { ...seed[1], blocks: [{ id: "b", opportunityId: "o1" }] } as unknown as DailyReport;
    const added = { id: "r3", date: "2026-11-03", blocks: [] } as unknown as DailyReport;
    persistReports([seed[0], changed, added], seed);
    const loaded = loadPersistedReports(seed);
    expect(loaded.map((r) => r.id)).toEqual(["r1", "r2", "r3"]);
    expect(loaded[0]).toBe(seed[0]);
    expect(loaded[1].blocks.length).toBe(1);
  });
  it("壊れた保存値は seed にフォールバック", () => {
    window.localStorage.setItem(REPORTS_STORAGE_KEY, "{broken");
    expect(loadPersistedReports(seed)).toBe(seed);
  });
});
