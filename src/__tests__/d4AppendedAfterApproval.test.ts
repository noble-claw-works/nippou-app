// D-4 案A（主上裁定 2026-12-02）: 承認済みの日報にも活動を足すが「承認後に追記」の印を付ける
import { describe, it, expect, beforeEach, vi } from "vitest";

let useAppStore: typeof import("../store").useAppStore;

beforeEach(async () => {
  window.localStorage.clear();
  vi.resetModules();
  useAppStore = (await import("../store")).useAppStore;
  useAppStore.getState().resetAll();
});

const setup = (date: string) => {
  const s = useAppStore.getState();
  const opp = s.opportunities.find((o) => o.status === "open")!;
  const nippou = s.reports.find((r) => r.userId === "u1" && r.date === date) ?? s.createReport("u1", date);
  return { opp, nippouId: nippou.id };
};
// 日報は 予定入力中 → 進行中 → 提出 → 承認 の順にしか進めないため、その順で承認する
const approve = (nippouId: string) => {
  const st = useAppStore.getState();
  st.confirmPlanning(nippouId);
  st.submitReport(nippouId);
  st.confirmReport(nippouId);
  expect(useAppStore.getState().reports.find((r) => r.id === nippouId)!.status).toBe("confirmed");
};
const blockOf = (nippouId: string, reportId: string) =>
  useAppStore.getState().reports.find((r) => r.id === nippouId)!.blocks.find((b) => b.sourceReportId === reportId);

describe("D-4 案A: 承認後に追記", () => {
  it("承認済みの日報に足した活動には印が付き、承認状態は変わらない", () => {
    const { opp, nippouId } = setup("2026-08-20");
    approve(nippouId);
    const created = useAppStore.getState().addOppActivityReport({
      opportunityId: opp.id, userId: "u1", reportDate: "2026-08-20", activityType: "visit", summary: "承認後の訪問",
    });
    useAppStore.getState().syncOppReportToNippou(created.id);
    const b = blockOf(nippouId, created.id);
    expect(b).toBeDefined();
    expect(b!.appendedAfterApproval).toBeTruthy();
    expect(useAppStore.getState().reports.find((r) => r.id === nippouId)!.status).toBe("confirmed");
  });

  it("未承認の日報に足した活動には印が付かない", () => {
    const { opp, nippouId } = setup("2026-08-21");
    const created = useAppStore.getState().addOppActivityReport({
      opportunityId: opp.id, userId: "u1", reportDate: "2026-08-21", activityType: "phone", summary: "通常の電話",
    });
    useAppStore.getState().syncOppReportToNippou(created.id);
    expect(blockOf(nippouId, created.id)!.appendedAfterApproval).toBeUndefined();
  });

  it("承認前に足した活動を承認後に書き直すと印が付く", () => {
    const { opp, nippouId } = setup("2026-08-22");
    const created = useAppStore.getState().addOppActivityReport({
      opportunityId: opp.id, userId: "u1", reportDate: "2026-08-22", activityType: "visit", summary: "初回",
    });
    useAppStore.getState().syncOppReportToNippou(created.id);
    expect(blockOf(nippouId, created.id)!.appendedAfterApproval).toBeUndefined();
    approve(nippouId);
    useAppStore.getState().syncOppReportToNippou(created.id);
    expect(blockOf(nippouId, created.id)!.appendedAfterApproval).toBeTruthy();
  });
});
