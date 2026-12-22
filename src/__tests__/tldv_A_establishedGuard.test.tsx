// WP-A 主上回答: 成立日の取り消し・ロック解除は管理者(role "admin")のみ（2026-12-22）
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Opportunity, ProposalProduct, Role } from "../types";
import { useAppStore } from "../store";
import { canUnlockEstablished, guardEstablishedProducts } from "../utils/establishedGuard";
import { isProductLocked } from "../utils/productLock";
import { ProposalProductFormFields } from "../components/opportunity/ProposalProductFormFields";

const D = "2026-12-01";
const pp = (id: string, ms?: ProposalProduct["milestones"]): ProposalProduct =>
  ({ id, productCategory: "life", productName: id, insurer: "X", insuredPersonId: "p1", monthlyPremium: 1, memo: "", ...(ms ? { milestones: ms } : {}) }) as ProposalProduct;

describe("canUnlockEstablished", () => {
  it.each([["admin", true], ["general", false], ["manager", false], ["executive", false]] as [Role, boolean][])("%s → %s", (r, ok) => {
    expect(canUnlockEstablished(r)).toBe(ok);
  });
});

describe("guardEstablishedProducts（ストア側ガード）", () => {
  const prev = [pp("a", { establishedDate: D }), pp("b")];
  it("非管理者は成立日を消せない・成立済み商品を削除できない", () => {
    for (const role of ["general", "manager", "executive"] as Role[]) {
      const cleared = guardEstablishedProducts(prev, [pp("a"), pp("b")], role);
      expect(cleared.find((p) => p.id === "a")?.milestones?.establishedDate).toBe(D);
      const deleted = guardEstablishedProducts(prev, [pp("b")], role);
      expect(deleted.map((p) => p.id).sort()).toEqual(["a", "b"]);
    }
  });
  it("成立日のない商品は非管理者でも削除できる", () => {
    expect(guardEstablishedProducts(prev, [pp("a", { establishedDate: D })], "general").map((p) => p.id)).toEqual(["a"]);
  });
  it("管理者は成立日を消せる・削除できる", () => {
    const cleared = guardEstablishedProducts(prev, [pp("a"), pp("b")], "admin");
    expect(cleared.find((p) => p.id === "a")?.milestones?.establishedDate).toBeUndefined();
    expect(guardEstablishedProducts(prev, [pp("b")], "admin")).toHaveLength(1);
  });
});

describe("isProductLocked とロール", () => {
  const o = { stage: "issued", status: "won", proposalProducts: [] } as unknown as Opportunity;
  it("成約案件は非管理者ならロック、管理者は解除", () => {
    expect(isProductLocked(o, pp("a"), "general")).toBe(true);
    expect(isProductLocked(o, pp("a"), "manager")).toBe(true);
    expect(isProductLocked(o, pp("a"), "executive")).toBe(true);
    expect(isProductLocked(o, pp("a"), "admin")).toBe(false);
  });
});

describe("ストア updateOpportunity", () => {
  const base = useAppStore.getState();
  beforeEach(() => useAppStore.setState({ currentRole: "general" }));
  it("一般ロールでは成立日を消す更新が無効、admin では有効", () => {
    const seedOpp = base.opportunities[0];
    const id = "guard-test-opp";
    useAppStore.setState({
      opportunities: [
        ...base.opportunities,
        { ...seedOpp, id, status: "open", stage: "contract", proposalProducts: [pp("a", { establishedDate: D }), pp("b", { establishedDate: D })] },
      ],
    });
    const stripped = () => useAppStore.getState().opportunities.find((o) => o.id === id)!.proposalProducts.map((p) => {
      const { establishedDate: _e, ...rest } = p.milestones ?? {};
      void _e;
      return { ...p, milestones: rest };
    });
    const count = () => useAppStore.getState().opportunities.find((o) => o.id === id)!.proposalProducts.filter((p) => p.milestones?.establishedDate).length;
    const before = count();
    useAppStore.getState().updateOpportunity(id, { proposalProducts: stripped() });
    expect(count()).toBe(before);
    useAppStore.setState({ currentRole: "admin" });
    useAppStore.getState().updateOpportunity(id, { proposalProducts: stripped() });
    expect(count()).toBe(0);
  });
});

describe("商品編集フォームの成立日入力", () => {
  const draft = {
    productCategory: "life", productName: "x", insurer: "X", insuredPersonId: "p1",
    monthlyPremium: 1, memo: "", milestones: { establishedDate: D },
  } as never;
  const renderIt = () => render(<ProposalProductFormFields value={draft} onChange={() => {}} errors={{}} householdId="c1" lockedEstablishedDate={D} />);
  it("一般は無効化、管理者は編集可", () => {
    useAppStore.setState({ currentRole: "general" });
    const { unmount } = renderIt();
    expect((screen.getByTestId("pp-input-establishedDate") as HTMLInputElement).disabled).toBe(true);
    unmount();
    useAppStore.setState({ currentRole: "admin" });
    renderIt();
    expect((screen.getByTestId("pp-input-establishedDate") as HTMLInputElement).disabled).toBe(false);
  });
});
