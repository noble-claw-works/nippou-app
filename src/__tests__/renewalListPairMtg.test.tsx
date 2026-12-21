// 更改一覧 ペアMTGモード / 詳細タブ留意事項のテスト
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RenewalListPage } from "../pages/RenewalListPage";
import { PairMtgTab } from "../pages/RenewalDetailPage/PairMtgTab";
import { useAppStore } from "../store";
import type { RenewalCase } from "../types";

function makeRc(overrides: Partial<RenewalCase> = {}): RenewalCase {
  const now = new Date().toISOString();
  return {
    id: "rc_pm_1",
    policyId: "pol_pm",
    householdId: "c1",
    contractorPersonId: "p1",
    contractorName: "ペア太郎",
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

function setup(rc: RenewalCase) {
  useAppStore.setState({
    renewalCases: [rc],
    currentRole: "admin",
    currentUserId: "u1",
  } as never);
  render(
    <MemoryRouter>
      <RenewalListPage />
    </MemoryRouter>,
  );
}

const stored = () =>
  useAppStore.getState().renewalCases.find((c) => c.id === "rc_pm_1")!;

describe("RenewalListPage ペアMTGモード", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("モード切替で3列が出て、編集用列は消える", () => {
    setup(makeRc());
    expect(screen.queryByText("予定手続き手段")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /ペアMTG/ }));
    expect(screen.getByRole("columnheader", { name: "予定手続き手段" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "超保険化提案" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "留意事項" })).toBeTruthy();
    expect(screen.queryByRole("columnheader", { name: "手続日" })).toBeNull();
    expect(screen.getByText(/ペアMTGモード/)).toBeTruthy();
  });

  it("select 変更で自動保存され、他キーは保持される", () => {
    setup(makeRc({ survey: { pairMtg: { notes: "既存" } } }));
    fireEvent.click(screen.getByRole("button", { name: /ペアMTG/ }));
    const sel = screen.getByLabelText("予定手続き手段") as HTMLSelectElement;
    const value = within(sel).getAllByRole("option")[1].getAttribute("value")!;
    fireEvent.change(sel, { target: { value } });
    expect(stored().survey.pairMtg?.plannedMethod).toBe(value);
    expect(stored().survey.pairMtg?.notes).toBe("既存");
  });

  it("留意事項は blur で保存、変更なしなら保存しない", () => {
    setup(makeRc());
    fireEvent.click(screen.getByRole("button", { name: /ペアMTG/ }));
    const input = screen.getByLabelText("留意事項") as HTMLInputElement;
    fireEvent.blur(input);
    expect(stored().survey.pairMtg).toBeUndefined();
    fireEvent.change(input, { target: { value: "電話は午後" } });
    fireEvent.blur(input);
    expect(stored().survey.pairMtg?.notes).toBe("電話は午後");
    fireEvent.change(input, { target: { value: "夜間不可" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(stored().survey.pairMtg?.notes).toBe("夜間不可");
  });
});

describe("PairMtgTab 留意事項", () => {
  it("編集→保存で notes が onSurveyChange に渡る", () => {
    const calls: unknown[] = [];
    render(
      <PairMtgTab
        rc={makeRc({ survey: { pairMtg: { notes: "旧" } } })}
        onSurveyChange={(p) => calls.push(p)}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "編集" }));
    fireEvent.change(screen.getByLabelText("留意事項"), {
      target: { value: "新しい留意" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    expect(calls).toEqual([{ pairMtg: { notes: "新しい留意" } }]);
  });
});
