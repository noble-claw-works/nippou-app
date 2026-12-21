// 更改一覧 ペアMTGモード 一括変更のテスト
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RenewalListPage } from "../pages/RenewalListPage";
import { useAppStore } from "../store";
import type { RenewalCase } from "../types";

function makeRc(id: string, name: string, overrides: Partial<RenewalCase> = {}): RenewalCase {
  const now = new Date().toISOString();
  return {
    id,
    policyId: "pol_" + id,
    householdId: "c1",
    contractorPersonId: "p1",
    contractorName: name,
    ownerUserId: "u1",
    insurer: "テスト保険",
    maturityDate: "2027-03-01",
    productType: "auto",
    method: "undecided",
    status: "not_started",
    survey: {},
    notes: [],
    activityLog: [],
    tasks: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  } as RenewalCase;
}

function setup() {
  useAppStore.setState({
    renewalCases: [
      makeRc("a", "甲", { survey: { pairMtg: { notes: "甲メモ", superInsuranceLoss: undefined } } }),
      makeRc("b", "乙", { survey: { pairMtg: { notes: "乙メモ" } } }),
      makeRc("c", "丙", { survey: { pairMtg: { notes: "丙メモ" } } }),
    ],
    currentRole: "admin",
    currentUserId: "u1",
  } as never);
  render(
    <MemoryRouter>
      <RenewalListPage />
    </MemoryRouter>,
  );
}
const pm = (id: string) =>
  useAppStore.getState().renewalCases.find((c) => c.id === id)!.survey.pairMtg;
const toPairMtg = () => fireEvent.click(screen.getByRole("button", { name: /ペアMTG/ }));
const firstOptionValue = (sel: HTMLElement) =>
  within(sel).getAllByRole("option")[1].getAttribute("value")!;

describe("RenewalListPage ペアMTG一括変更", () => {
  beforeEach(() => localStorage.clear());

  it("閲覧/編集モードではチェック列が出ない", () => {
    setup();
    expect(screen.queryByLabelText("全選択")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /編集/ }));
    expect(screen.queryByLabelText("全選択")).toBeNull();
    expect(screen.queryByLabelText("甲を選択")).toBeNull();
  });

  it("全選択 / 一部選択(indeterminate) とバー表示", () => {
    setup();
    toPairMtg();
    expect(screen.queryByTestId("pairmtg-bulk-bar")).toBeNull();
    const all = screen.getByLabelText("全選択") as HTMLInputElement;
    fireEvent.click(screen.getByLabelText("甲を選択"));
    expect(all.indeterminate).toBe(true);
    expect(all.checked).toBe(false);
    expect(screen.getByText("1件選択中")).toBeTruthy();
    fireEvent.click(all);
    expect(all.checked).toBe(true);
    expect(all.indeterminate).toBe(false);
    expect(screen.getByText("3件選択中")).toBeTruthy();
    fireEvent.click(all);
    expect(screen.queryByTestId("pairmtg-bulk-bar")).toBeNull();
  });

  it("未指定なら適用は disabled", () => {
    setup();
    toPairMtg();
    fireEvent.click(screen.getByLabelText("甲を選択"));
    expect(
      (screen.getByRole("button", { name: "選択した行に適用" }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("適用は選択行のみ更新し、空項目・他キーは維持。適用後は選択クリアと完了表示", () => {
    setup();
    toPairMtg();
    fireEvent.click(screen.getByLabelText("甲を選択"));
    fireEvent.click(screen.getByLabelText("乙を選択"));
    const sel = screen.getByLabelText("一括: 予定手続き手段");
    const v = firstOptionValue(sel);
    fireEvent.change(sel, { target: { value: v } });
    fireEvent.click(screen.getByRole("button", { name: "選択した行に適用" }));
    expect(pm("a")?.plannedMethod).toBe(v);
    expect(pm("b")?.plannedMethod).toBe(v);
    expect(pm("a")?.notes).toBe("甲メモ");
    expect(pm("b")?.notes).toBe("乙メモ");
    expect(pm("c")?.plannedMethod).toBeUndefined();
    expect(screen.getByText("2件に適用しました")).toBeTruthy();
    expect(screen.queryByText(/件選択中/)).toBeNull();
    expect((screen.getByLabelText("甲を選択") as HTMLInputElement).checked).toBe(false);
  });

  it("留意事項・超保険化提案も一括適用できる", () => {
    setup();
    toPairMtg();
    fireEvent.click(screen.getByLabelText("全選択"));
    const loss = screen.getByLabelText("一括: 超保険化提案");
    fireEvent.change(loss, { target: { value: firstOptionValue(loss) } });
    fireEvent.change(screen.getByLabelText("一括: 留意事項"), { target: { value: "一括メモ" } });
    fireEvent.click(screen.getByRole("button", { name: "選択した行に適用" }));
    for (const id of ["a", "b", "c"]) {
      expect(pm(id)?.notes).toBe("一括メモ");
      expect(pm(id)?.superInsuranceLoss).toBe(firstOptionValue(loss));
    }
  });

  it("モード切替で選択がクリアされる", () => {
    setup();
    toPairMtg();
    fireEvent.click(screen.getByLabelText("甲を選択"));
    fireEvent.click(screen.getByRole("button", { name: /閲覧/ }));
    toPairMtg();
    expect((screen.getByLabelText("甲を選択") as HTMLInputElement).checked).toBe(false);
    expect(screen.queryByText(/件選択中/)).toBeNull();
  });

  it("適用後に選び直して全部外すと「N件に適用しました」は消える", () => {
    setup();
    toPairMtg();
    fireEvent.click(screen.getByLabelText("甲を選択"));
    const sel = screen.getByLabelText("一括: 予定手続き手段");
    fireEvent.change(sel, { target: { value: firstOptionValue(sel) } });
    fireEvent.click(screen.getByRole("button", { name: "選択した行に適用" }));
    expect(screen.getByText("1件に適用しました")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("乙を選択"));
    expect(screen.queryByText(/件に適用しました/)).toBeNull();
    fireEvent.click(screen.getByLabelText("乙を選択"));
    expect(screen.queryByText(/件に適用しました/)).toBeNull();
    expect(screen.queryByTestId("pairmtg-bulk-bar")).toBeNull();
  });

  it("ペアMTGモードでは3入力列が表示され、必要の薄い列は隠れる。モードボタンは折り返さない", () => {
    setup();
    expect(screen.getByRole("button", { name: /ペアMTG/ }).className).toContain("whitespace-nowrap");
    toPairMtg();
    const hidden = screen.getAllByRole("columnheader", { hidden: true }).filter((th) => th.className.includes("hidden"));
    expect(hidden.map((th) => th.textContent)).toEqual(["団体名", "保険会社", "FC日 / FC基点", "前年保険料"]);
    expect(screen.getAllByLabelText("留意事項").length).toBeGreaterThan(0);
  });
});
