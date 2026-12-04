// W8: 「活動を記録」を案件詳細のモーダルで開く（URL クエリ ?record=）
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { useAppStore } from "../store";
import { OpportunityDetailPage } from "../pages/OpportunityDetailPage";
import type { Opportunity } from "../types";

function makeOpp(): Opportunity {
  const o = useAppStore.getState().addOpportunity({
    householdId: "c1",
    ownerId: "u1",
    title: "W8 案件",
    stage: "first_consult",
    status: "open",
    targetPersonIds: ["p1"],
    productCategories: ["life"],
    milestones: { firstConsultDate: "2026-10-01" },
    proposalProducts: [],
    needsAnalysisDone: false,
    illustrationProvided: false,
    tags: [],
    memo: "",
  });
  return useAppStore.getState().opportunities.find((x) => x.id === o.id)!;
}

function Loc() {
  const l = useLocation();
  return <div data-testid="loc">{l.pathname + l.search}</div>;
}

function setup(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Loc />
      <Routes>
        <Route path="/opportunities/:id" element={<OpportunityDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("W8 活動を記録モーダル", () => {
  it("ボタンでモーダルが開き、URL に ?record=new が入る。ページ遷移しない", () => {
    const opp = makeOpp();
    setup(`/opportunities/${opp.id}`);
    expect(screen.queryByTestId("record-activity-modal")).toBeNull();
    fireEvent.click(screen.getByTestId("record-activity-button"));
    const dlg = screen.getByTestId("record-activity-modal");
    expect(within(dlg).getByRole("heading", { name: "活動を記録" })).toBeTruthy();
    expect(screen.getByTestId("loc").textContent).toBe(
      `/opportunities/${opp.id}?record=new`,
    );
  });

  it("?record=new の直リンクでモーダルが開く", () => {
    const opp = makeOpp();
    setup(`/opportunities/${opp.id}?record=new`);
    expect(screen.getByTestId("record-activity-modal")).toBeTruthy();
  });

  it("サマリ未入力は保存できず、入力して保存すると活動が増えモーダルが閉じる", () => {
    const opp = makeOpp();
    setup(`/opportunities/${opp.id}`);
    fireEvent.click(screen.getByTestId("record-activity-button"));
    const dlg = screen.getByTestId("record-activity-modal");
    fireEvent.click(within(dlg).getByText("報告を保存して日報に反映"));
    expect(
      useAppStore.getState().oppActivityReports.filter((r) => r.opportunityId === opp.id),
    ).toHaveLength(0);
    expect(screen.getByTestId("record-activity-modal")).toBeTruthy();

    const ta = dlg.querySelector("textarea")!;
    fireEvent.change(ta, { target: { value: "訪問して提案" } });
    fireEvent.click(within(dlg).getByText("報告を保存して日報に反映"));
    expect(
      useAppStore.getState().oppActivityReports.filter((r) => r.opportunityId === opp.id),
    ).toHaveLength(1);
    expect(screen.queryByTestId("record-activity-modal")).toBeNull();
  });

  it("未入力ならキャンセル・×・Esc で確認なしに閉じる", () => {
    const opp = makeOpp();
    setup(`/opportunities/${opp.id}`);
    for (const close of [
      () => fireEvent.click(screen.getByText("キャンセル")),
      () => fireEvent.click(screen.getByLabelText("閉じる")),
      () => fireEvent.keyDown(document, { key: "Escape" }),
    ]) {
      fireEvent.click(screen.getByTestId("record-activity-button"));
      expect(screen.getByTestId("record-activity-modal")).toBeTruthy();
      close();
      expect(screen.queryByTestId("record-activity-modal")).toBeNull();
    }
  });

  it("入力済みで閉じようとすると破棄確認。キャンセルなら残り、破棄で閉じる", () => {
    const opp = makeOpp();
    setup(`/opportunities/${opp.id}`);
    fireEvent.click(screen.getByTestId("record-activity-button"));
    const dlg = screen.getByTestId("record-activity-modal");
    fireEvent.change(dlg.querySelector("textarea")!, { target: { value: "途中" } });
    fireEvent.click(screen.getByLabelText("閉じる"));
    expect(screen.getByText("入力を破棄しますか？")).toBeTruthy();
    // 確認中の Esc は確認だけ閉じ、モーダルは残る
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByText("入力を破棄しますか？")).toBeNull();
    expect(screen.getByTestId("record-activity-modal")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("閉じる"));
    fireEvent.click(screen.getByText("破棄して戻る"));
  });

  it("活動履歴の「開いて直す」で同じモーダルが編集モードで開く", () => {
    const opp = makeOpp();
    const created = useAppStore.getState().addOppActivityReport({
      opportunityId: opp.id,
      userId: "u1",
      reportDate: "2026-11-01",
      activityType: "visit",
      summary: "既存の報告",
    });
    useAppStore.getState().syncOppReportToNippou(created.id);
    setup(`/opportunities/${opp.id}`);
    const links = screen.getAllByTestId("activity-edit-link");
    fireEvent.click(links[0]);
    const dlg = screen.getByTestId("record-activity-modal");
    expect(within(dlg).getByRole("heading", { name: "商談活動報告（編集）" })).toBeTruthy();
    expect(screen.getByTestId("loc").textContent).toContain(`record=${created.id}`);
  });
});
