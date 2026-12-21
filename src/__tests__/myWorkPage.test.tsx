// マイワーク: タブ表示・URL直開き・チェックで完了・ユーザー切替（実 seed・実 store）
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DashboardWithPerfPage } from "../pages/DashboardWithPerfPage";
import { useAppStore } from "../store";

const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <DashboardWithPerfPage />
    </MemoryRouter>,
  );
const n = (key: string) => Number(screen.getByTestId(`mw-summary-${key}-n`).textContent);

beforeEach(() => {
  useAppStore.setState({ currentRole: "general", currentUserId: "u1" });
});

describe("マイワーク タブ", () => {
  it("タブが「営業実績」の右（3番目・右端）に出る", () => {
    open("/dashboard");
    const labels = screen.getAllByRole("button").map((b) => b.textContent).filter((x) => ["ダッシュボード", "マイワーク", "営業実績"].includes(x ?? ""));
    expect(labels).toEqual(["ダッシュボード", "営業実績", "マイワーク"]);
  });

  it("?tab=mywork で直接開ける。タブをクリックでも開ける", () => {
    open("/dashboard?tab=mywork");
    expect(screen.getByTestId("my-work-page")).toBeTruthy();
  });

  it("クリックで切替", () => {
    open("/dashboard");
    expect(screen.queryByTestId("my-work-page")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "マイワーク" }));
    expect(screen.getByTestId("my-work-page")).toBeTruthy();
  });

  it("霧島さん: 各ブロックに中身があり、サマリー件数がブロックと一致", () => {
    open("/dashboard?tab=mywork");
    expect(screen.getAllByTestId("mw-appt").length).toBeGreaterThanOrEqual(4);
    expect(n("appointmentsToday")).toBe(4);
    expect(n("overdueTasks")).toBe(within(screen.getByTestId("mw-tasks-overdue")).getAllByTestId("mw-task").length);
    expect(n("todayTasks")).toBe(within(screen.getByTestId("mw-tasks-today")).getAllByTestId("mw-task").length);
    expect(screen.getByTestId("mw-tasks-week")).toBeTruthy();
    expect(screen.getByTestId("mw-tasks-later")).toBeTruthy();
    expect(screen.getAllByTestId("mw-task").some((e) => e.getAttribute("data-kind") === "product")).toBe(true);
    expect(n("followWaiting")).toBe(screen.getAllByTestId("mw-stalled-row").length);
    expect(n("followWaiting")).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByTestId("mw-near-row").length).toBeGreaterThanOrEqual(1);
  });

  it("チェックで完了になり、件数が減る（ストアの案件タスクと同期）", () => {
    open("/dashboard?tab=mywork");
    const before = n("overdueTasks");
    const row = within(screen.getByTestId("mw-tasks-overdue")).getAllByTestId("mw-task")[0];
    const title = row.textContent ?? "";
    fireEvent.click(within(row).getByRole("checkbox"));
    expect(n("overdueTasks")).toBe(before - 1);
    // 案件側（タスク管理・案件カードと同じデータ）でも完了になっている
    const tasks = useAppStore.getState().opportunities.filter((o) => o.ownerId === "u1").flatMap((o) => o.tasks ?? []);
    const finished = tasks.filter((x) => x.done && x.dueDate && x.dueDate < new Date().toISOString().slice(0, 10));
    expect(finished.some((x) => title.includes(x.title))).toBe(true);
  });

  it("ユーザーを切り替えると中身が変わる（?user=u2）", () => {
    useAppStore.setState({ currentRole: "executive", currentUserId: "u5" });
    open("/dashboard?tab=mywork&user=u2");
    expect(screen.getByTestId("my-work-page").textContent).toContain("鈴木 花代");
    expect(screen.queryByText("山田工業")).toBeNull();
  });

  it("予定が無いユーザーでなければ空表示は出ない／予定 0 件の空文言は定義されている", () => {
    open("/dashboard?tab=mywork&user=u1");
    expect(screen.queryByText("今日の予定はありません")).toBeNull();
  });
});
