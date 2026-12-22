// 305 D-1: まとめ入力のステージ日付は商品の値を表示・編集 / 案件詳細の商品編集ボタン
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { Opportunity, ProposalProduct, Role } from "../types";
import { useAppStore } from "../store";
import { OpportunityCardDetails } from "../pages/HouseholdBatchEntryPage/OpportunityCardDetails";
import { ProductsTab } from "../pages/OpportunityDetailPage/ProductsTab";
import { ProposalProductEditModal } from "../components/opportunity/ProposalProductEditModal";
import type { DraftOpportunity } from "../utils/householdBatchEntry";

const prod = (id: string, ms: Record<string, string>, extra: Partial<ProposalProduct> = {}) =>
  ({ id, productCategory: "auto", productName: "自動車保険" + id, insurer: "X", insuredPersonId: "", monthlyPremium: 1000, milestones: ms, ...extra }) as unknown as ProposalProduct;

function renderDetails(products: ProposalProduct[], role: Role, onUpdate = vi.fn()) {
  const opp = { id: "opp-x", proposalProducts: products, tasks: [], deficiencies: [], milestones: {} } as unknown as Opportunity;
  useAppStore.setState({ opportunities: [opp], currentRole: role } as never);
  const draft = { ...opp, _isNew: false, _isDirty: false, _isOpen: true } as unknown as DraftOpportunity;
  render(
    <OpportunityCardDetails draft={draft} detailsOpen setDetailsOpen={() => {}} milestones={{}} milestoneWarnings={[]}
      deficiencies={[]} todayStr="2026-12-22" onMilestoneChange={() => {}} onAddDeficiency={() => {}}
      onRemoveDeficiency={() => {}} onUpdateDeficiencyField={() => {}} onUpdate={onUpdate} />,
  );
  return onUpdate;
}
const est = () => screen.getAllByLabelText(/成立日|始期日/)[0] as HTMLInputElement;

describe("D-1 まとめ入力 商品の3日付", () => {
  beforeEach(() => document.body.replaceChildren());
  const one = () => [prod("1", { establishedDate: "2027-01-21", contractDate: "2027-01-10" })];
  it("商品の値が欄に出る", () => {
    renderDetails(one(), "admin");
    expect(est().value).toContain("2027");
    expect((screen.getByLabelText("契約日") as HTMLInputElement).value).toContain("2027");
  });
  it("管理者以外は成立日 disabled + title", () => {
    renderDetails(one(), "general");
    expect(est().disabled).toBe(true);
    expect(est().title).toBe("成立日の取り消しは管理者のみ可能です");
  });
  it("管理者は編集でき全商品（失注除く）へ反映", () => {
    const ps = [prod("1", { establishedDate: "2027-01-21" }), prod("2", { establishedDate: "2027-01-21" }), prod("3", {}, { stage: "lost" } as never)];
    const onUpdate = renderDetails(ps, "admin");
    fireEvent.change(est(), { target: { value: "2027-02-01" } });
    const patch = onUpdate.mock.calls[0][0];
    expect(patch.milestones).toBeUndefined();
    expect(patch.proposalProducts.map((p: ProposalProduct) => p.milestones?.establishedDate)).toEqual(["2027-02-01", "2027-02-01", undefined]);
  });
  it("商品ごとに値が違うと disabled と案内文", () => {
    renderDetails([prod("1", { contractDate: "2027-01-01" }), prod("2", { contractDate: "2027-01-05" })], "admin");
    expect((screen.getByLabelText("契約日") as HTMLInputElement).disabled).toBe(true);
    expect(screen.getAllByText("商品ごとに異なります（案件詳細の提案商品で編集）").length).toBeGreaterThan(0);
  });
});

describe("D-1 案件詳細 商品編集", () => {
  beforeEach(() => document.body.replaceChildren());
  const opp = (ps: ProposalProduct[]) => ({ id: "o", proposalProducts: ps, tasks: [] }) as unknown as Opportunity;
  it("編集ボタンで onEdit。失注商品には出ない", () => {
    const onEdit = vi.fn();
    const ps = [prod("1", {}), prod("2", {}, { stage: "lost" } as never)];
    render(<MemoryRouter><ProductsTab opp={opp(ps)} persons={[]} onAdd={() => {}} onEdit={onEdit} onDelete={() => {}} /></MemoryRouter>);
    fireEvent.click(screen.getByLabelText("自動車保険1を編集"));
    expect(onEdit).toHaveBeenCalledWith(ps[0]);
    expect(screen.queryByLabelText("自動車保険2を編集")).toBeNull();
  });
  it.each([["general", true], ["admin", false]] as [Role, boolean][])("モーダルの成立日欄 %s disabled=%s", (role, dis) => {
    useAppStore.setState({ currentRole: role } as never);
    render(<ProposalProductEditModal product={prod("1", { establishedDate: "2027-01-21" })} opportunityId="o" householdId="c1" onClose={() => {}} onSave={() => {}} />);
    expect((screen.getAllByLabelText(/成立日|始期日/)[0] as HTMLInputElement).disabled).toBe(dis);
  });
});
