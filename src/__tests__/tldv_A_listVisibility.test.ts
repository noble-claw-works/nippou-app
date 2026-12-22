// WP-A: 商談一覧で案件が消えない（AT-OPP-1〜4, 10）
import { describe, it, expect, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useAppStore } from "../store";
import { useOpportunitiesFilter } from "../pages/opportunities/useOpportunitiesFilter";
import { currentStage } from "../utils/currentStage";
import { opportunityOutcome } from "../utils/opportunityOutcome";
import { STAGE_TABS } from "../pages/opportunities/constants";
import type { Opportunity } from "../types";

const D = "2026-12-01";

function makeOpp(): Opportunity {
  return useAppStore.getState().addOpportunity({
    householdId: "c1", ownerId: "u1", title: "消えない案件", stage: "first_consult", status: "open",
    targetPersonIds: ["p1"], productCategories: ["life"],
    proposalProducts: [{
      id: "pa", productCategory: "life", productName: "商品A", insurer: "X",
      insuredPersonId: "p1", monthlyPremium: 1000, memo: "",
    }],
    needsAnalysisDone: false, illustrationProvided: false, tags: [], memo: "",
  });
}
const get = (id: string) => useAppStore.getState().opportunities.find((o) => o.id === id)!;
const setMs = (id: string, ms: Record<string, string | undefined>) => {
  const o = get(id);
  const products = o.proposalProducts.map((p) => ({ ...p, milestones: { ...(p.milestones ?? {}), ...ms } }));
  useAppStore.getState().updateOpportunity(id, { proposalProducts: products });
};

/** 一覧ページの既定状態（既定タブ＝STAGE_TABS 先頭・進行中のみ ON）で表示される案件 */
function defaultView(): Opportunity[] {
  const s = useAppStore.getState();
  const { result } = renderHook(() =>
    useOpportunitiesFilter({
      opportunities: s.opportunities, persons: s.persons, customers: s.customers,
      activeTab: STAGE_TABS[0].key, openOnly: true, ownerFilter: "all", catFilter: "all",
      sortKey: "contractor", sortAsc: true, isLostTab: false,
    }),
  );
  return result.current.filtered;
}

describe("tldv_A_listVisibility 商談一覧の行方不明", () => {
  let id: string;
  beforeEach(() => { id = makeOpp().id; });

  it("AT-OPP-1: 契約予定日を入れても既定表示に残る", () => {
    expect(STAGE_TABS[0].key).toBe("all_open");
    setMs(id, { applicationDate: D });
    expect(defaultView().some((o) => o.id === id)).toBe(true);
  });

  it("AT-OPP-2: 契約日を入れても既定表示に残り、段は契約", () => {
    setMs(id, { applicationDate: D });
    setMs(id, { contractDate: D });
    expect(defaultView().some((o) => o.id === id)).toBe(true);
    expect(currentStage(get(id))).toBe("contract");
  });

  it("AT-OPP-3: 成立日で商談中から外れ status=won", () => {
    setMs(id, { contractDate: D });
    setMs(id, { establishedDate: D });
    expect(defaultView().some((o) => o.id === id)).toBe(false);
    expect(get(id).status).toBe("won");
  });

  it("AT-OPP-4: 成立日を空にすると商談中に戻る（進捗記録のある案件）", () => {
    useAppStore.getState().changeOpportunityStage(id, "issued", "テスト", "u1");
    expect(get(id).status).toBe("won");
    useAppStore.setState({ currentRole: "admin" }); // 成立日の取り消しは管理者のみ（主上確定 2026-12-22）
    setMs(id, { establishedDate: undefined });
    expect(get(id).status).toBe("open");
    expect(get(id).stage).not.toBe("issued");
    expect(defaultView().some((o) => o.id === id)).toBe(true);
  });

  it("AT-OPP-10: seed のうち全商品成立でない案件は既定表示に含まれる", () => {
    const s = useAppStore.getState();
    const expected = s.opportunities.filter((o) => opportunityOutcome(o) === "open");
    const shown = new Set(defaultView().map((o) => o.id));
    expect(expected.length).toBeGreaterThan(0);
    for (const o of expected) expect(shown.has(o.id)).toBe(true);
  });

  it("回帰: 成立案件は成立タブ（進行中のみ ON でも）で見える", () => {
    setMs(id, { establishedDate: D });
    const s = useAppStore.getState();
    const { result } = renderHook(() =>
      useOpportunitiesFilter({
        opportunities: s.opportunities, persons: s.persons, customers: s.customers,
        activeTab: "issued", openOnly: true, ownerFilter: "all", catFilter: "all",
        sortKey: "contractor", sortAsc: true, isLostTab: false,
      }),
    );
    expect(result.current.filtered.some((o) => o.id === id)).toBe(true);
  });
});
