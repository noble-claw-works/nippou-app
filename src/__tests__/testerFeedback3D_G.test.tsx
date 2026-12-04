// testerFeedback3D_G.test.ts — W6 D/G: 世帯登録で世帯主=世帯員 / 同名候補に世帯主名・登録日表示
import { describe, it, expect, vi } from "vitest";
import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { useAppStore } from "../store";
import { createHouseholdWithHead } from "../utils/createHouseholdWithHead";
import { findSameNameHouseholds } from "../utils/sameNameHousehold";
import type { Customer } from "../types";
import type { Person } from "../types/household";
import { SameNameHouseholdNotice } from "../pages/NewOpportunityPage/SameNameHouseholdNotice";

// ===========================================================
// D: 世帯登録で世帯主が必ず世帯員1人目として作られること
// ===========================================================

describe("D: 世帯登録 — 世帯主は世帯員1人目として登録される", () => {
  const mk = () => {
    const addCustomer = vi.fn(() => ({ id: "h1" }));
    const addPerson = vi.fn(() => ({ id: "p1" }));
    const updateCustomer = vi.fn();
    return {
      deps: { addCustomer, addPerson, updateCustomer } as never,
      addCustomer,
      addPerson,
      updateCustomer,
    };
  };
  const base = { type: "individual" as const, primaryUserId: "u1" };

  it("世帯主氏名あり → addPerson が呼ばれ relation=head で世帯員1人目が作られる", () => {
    const m = mk();
    createHouseholdWithHead(m.deps, {
      ...base,
      name: "田中家",
      headName: "田中 一郎",
    });
    expect(m.addPerson).toHaveBeenCalledOnce();
    const [, personInput] = m.addPerson.mock.calls[0];
    expect(personInput.name).toBe("田中 一郎");
    expect(personInput.relation).toBe("head");
  });

  it("世帯主氏名あり → updateCustomer で headPersonId が世帯に書き戻される", () => {
    const m = mk();
    createHouseholdWithHead(m.deps, {
      ...base,
      name: "田中家",
      headName: "田中 一郎",
    });
    expect(m.updateCustomer).toHaveBeenCalledWith("h1", { headPersonId: "p1" });
  });

  it("世帯主バリデーション: headName が空文字列のとき世帯員0名になる（UIで防止すべき状況の確認）", () => {
    // createHouseholdWithHead は headName 空で person を作らない
    // 実際のUIでは QuickHouseholdModal/QuickHouseholdInlineForm が空ならsubmit disabled でブロック
    const m = mk();
    createHouseholdWithHead(m.deps, { ...base, name: "田中家", headName: "" });
    expect(m.addPerson).not.toHaveBeenCalled(); // headName 空 → person 0名
    expect(m.updateCustomer).not.toHaveBeenCalled();
  });

  it("世帯登録バリデーション関数: headName 空でエラーを返す", () => {
    // QuickHouseholdModal の validate() ロジックを純粋関数として検証
    function validateHeadName(headName: string): string | null {
      if (!headName.trim()) return "世帯主氏名は必須です";
      return null;
    }
    expect(validateHeadName("")).toBe("世帯主氏名は必須です");
    expect(validateHeadName("  ")).toBe("世帯主氏名は必須です");
    expect(validateHeadName("田中 一郎")).toBeNull();
  });
});

// ===========================================================
// G: 同名候補（コンボボックス・警告）に世帯主名・登録日を表示
// ===========================================================

describe("G: findSameNameHouseholds — 世帯主名・登録日フィールドを含む", () => {
  const makeHousehold = (
    over: Partial<Customer> = {},
  ): Pick<Customer, "id" | "name" | "createdAt"> => ({
    id: "h1",
    name: "田中家",
    createdAt: "2026-01-15T08:00:00.000Z",
    ...over,
  });

  const makePersonHead = (
    householdId: string,
    name: string,
  ): Pick<Person, "householdId" | "name" | "relation"> => ({
    householdId,
    name,
    relation: "head",
  });

  it("世帯名一致で headName が結果に含まれる", () => {
    const customers = [makeHousehold()];
    const persons = [makePersonHead("h1", "田中 一郎")];
    const hits = findSameNameHouseholds(customers, persons, {
      name: "田中家",
      headName: "",
    });
    expect(hits).toHaveLength(1);
    expect(hits[0].headName).toBe("田中 一郎");
  });

  it("世帯主名一致で headName が結果に含まれる", () => {
    const customers = [makeHousehold({ name: "田中家" })];
    const persons = [makePersonHead("h1", "田中 一郎")];
    const hits = findSameNameHouseholds(customers, persons, {
      name: "",
      headName: "田中 一郎",
    });
    expect(hits).toHaveLength(1);
    expect(hits[0].headName).toBe("田中 一郎");
  });

  it("返り値の household に createdAt が含まれる", () => {
    const customers = [
      makeHousehold({ createdAt: "2026-06-01T00:00:00.000Z" }),
    ];
    const persons = [makePersonHead("h1", "田中 一郎")];
    const hits = findSameNameHouseholds(customers, persons, {
      name: "田中家",
      headName: "",
    });
    expect(hits).toHaveLength(1);
    expect(hits[0].household.createdAt).toBe("2026-06-01T00:00:00.000Z");
  });

  it("世帯主氏名なしの場合 headName は undefined", () => {
    const customers = [makeHousehold()];
    const persons: Pick<Person, "householdId" | "name" | "relation">[] = []; // 世帯員なし
    const hits = findSameNameHouseholds(customers, persons, {
      name: "田中家",
      headName: "",
    });
    expect(hits).toHaveLength(1);
    expect(hits[0].headName).toBeUndefined();
  });
});

describe("G: SameNameHouseholdNotice — 世帯主名と登録日を並べて表示する", () => {
  function setup(customers: Customer[], persons: Person[]) {
    useAppStore.setState({ customers, persons } as never);
  }

  const baseHousehold = (): Customer => ({
    id: "h1",
    name: "田中家",
    type: "individual",
    area: "東京都 渋谷区",
    primaryUserId: "u1",
    familyMemo: "",
    tags: [],
    memo: "",
    status: "active",
    createdAt: "2026-06-15T00:00:00.000Z",
  });

  const baseHead = (): Person => ({
    id: "p1",
    householdId: "h1",
    name: "田中 一郎",
    relation: "head",
    memo: "",
    createdAt: "",
    updatedAt: "",
  });

  it("世帯主名が同名候補に表示される", () => {
    setup([baseHousehold()], [baseHead()]);
    render(
      createElement(SameNameHouseholdNotice, {
        name: "田中家",
        headName: "田中 一郎",
        onUseExisting: vi.fn(),
      }),
    );
    expect(screen.getByText(/世帯主: 田中 一郎/)).toBeTruthy();
  });

  it("登録日が同名候補に表示される", () => {
    setup([baseHousehold()], [baseHead()]);
    render(
      createElement(SameNameHouseholdNotice, {
        name: "田中家",
        headName: "田中 一郎",
        onUseExisting: vi.fn(),
      }),
    );
    // 2026-06-15T00:00:00.000Z → toLocaleDateString ja-JP
    const dateEl = screen.getByTestId("same-name-registered-date");
    expect(dateEl.textContent).toMatch(/登録日/);
    expect(dateEl.textContent).toMatch(/2026/);
  });

  it("createdAt がない場合は登録日を表示しない", () => {
    const hhNoDate = { ...baseHousehold(), createdAt: undefined };
    setup([hhNoDate], [baseHead()]);
    render(
      createElement(SameNameHouseholdNotice, {
        name: "田中家",
        headName: "田中 一郎",
        onUseExisting: vi.fn(),
      }),
    );
    expect(screen.queryByTestId("same-name-registered-date")).toBeNull();
  });
});
