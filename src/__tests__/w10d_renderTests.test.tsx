// W10d: W10b 4・6・9・10・11 と W10c 作成エラー全件表示の描画テスト
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { useAppStore } from "../store";
import { QuickPolicyIssueModal } from "../components/policy/QuickPolicyIssueModal";
import { PoliciesSection } from "../pages/HouseholdDetailPage/PoliciesSection";
import { PolicyDetailPage } from "../pages/PolicyDetailPage";
import { InsuranceProductsTab } from "../pages/admin/InsuranceProductsTab";
import { QuickOpportunityModal } from "../components/opportunity/QuickOpportunityModal";

const persons = [
  { id: "p1", name: "伊藤 和子" },
  { id: "p2", name: "伊藤 次郎" },
];
const ext = { name: "山田 花子", relation: "" };

function makeOppWithProduct() {
  const st = useAppStore.getState();
  const o = st.addOpportunity({
    householdId: "c1", ownerId: "u1", title: "W10d 発行", stage: "proposed", status: "open",
    targetPersonIds: [], productCategories: ["life"], milestones: {},
    proposalProducts: [{
      id: "pp1", productName: "終身保険X", insurer: "A社", productCategory: "life", monthlyPremium: 5000,
      contractorExternal: ext, insuredPersonId: "p2",
    } as never],
    needsAnalysisDone: false, illustrationProvided: false, tags: [], memo: "",
  });
  return useAppStore.getState().opportunities.find((x) => x.id === o.id)!;
}

describe("W10b-4 発行確認モーダル", () => {
  it("注記と契約者・被保険者の行が出る", () => {
    const opp = makeOppWithProduct();
    useAppStore.setState({ persons: [...useAppStore.getState().persons.filter((p) => !["p1", "p2"].includes(p.id)), ...(persons as never[])] } as never);
    render(<QuickPolicyIssueModal opportunity={opp} onClose={() => {}} />);
    expect(screen.getByTestId("issue-status-note").textContent).toBe(
      "発行すると、この案件は「成立」になり、契約は「申込中」で登録されます。",
    );
    expect(screen.getByTestId("issue-contractor").textContent).toContain("契約者: 山田 花子（世帯外）");
    expect(screen.getByTestId("issue-insured").textContent).toContain("被保険者:");
  });
  it("発行するとトーストに「申込中」「成立」が出て完了画面になる", () => {
    const opp = makeOppWithProduct();
    render(<QuickPolicyIssueModal opportunity={opp} onClose={() => {}} />);
    fireEvent.click(screen.getByText(/契約へ反映/));
    const msgs = useAppStore.getState().toasts.map((t) => t.message).join("|");
    expect(msgs).toContain("「申込中」で登録し、案件を「成立」にしました");
    expect(screen.getByText(/契約発行完了/)).toBeTruthy();
  });
});

describe("W10b-10 世帯の契約一覧の行", () => {
  it("契約者 ／ 被保険者 が出る（世帯外含む）", () => {
    const pol = {
      id: "pol1", householdId: "c1", productName: "P", insurer: "I", status: "inforce",
      contractorPersonId: "p1", insuredPersonIds: ["p2"], insuredExternal: ext, coverages: [], premium: 1000,
    };
    render(
      <PoliciesSection
        householdId="c1" persons={persons} activePolicies={[pol as never]} closedPolicies={[]}
        onAddPolicy={() => {}} onEditPolicy={() => {}} onDeletePolicy={() => {}}
      />,
    );
    const t = screen.getByTestId("policy-row-parties").textContent!.replace(/\s+/g, " ");
    expect(t).toContain("契約者: 伊藤 和子 ／ 被保険者: 伊藤 次郎、山田 花子（世帯外）");
  });
});

describe("W10b-11 契約詳細の被保険者", () => {
  it("被保険者が世帯外込みで出る", () => {
    const st = useAppStore.getState();
    const pol = {
      id: "pol-w10d", householdId: "c1", ownerId: "u1", productName: "P", insurer: "I", status: "inforce",
      contractorPersonId: "p1", insuredPersonIds: ["p2"], insuredExternal: ext, coverages: [], premium: 1000,
      startDate: "2026-01-01", productCategory: "life", tags: [],
    };
    useAppStore.setState({
      policies: [...st.policies, pol as never],
      persons: [...st.persons.filter((p) => !["p1", "p2"].includes(p.id)), ...(persons as never[])],
    } as never);
    render(
      <MemoryRouter initialEntries={["/policies/pol-w10d"]}>
        <Routes><Route path="/policies/:id" element={<PolicyDetailPage />} /></Routes>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("policy-detail-insured").textContent).toContain("伊藤 次郎、山田 花子（世帯外）");
  });
});

describe("W10b-9 保険商品タブ", () => {
  it("説明文・無効バッジ・トースト（無効化／有効化）", () => {
    const st = useAppStore.getState();
    const active = st.insuranceProducts.find((p) => p.isActive)!;
    render(<InsuranceProductsTab canEdit />);
    expect(screen.getByText(/無効にした商品は候補に出ません。データは残り、いつでも有効に戻せます/)).toBeTruthy();
    expect(screen.queryAllByTestId("inactive-badge").length).toBe(
      st.insuranceProducts.filter((p) => !p.isActive).length,
    );
    const before = screen.queryAllByTestId("inactive-badge").length;
    fireEvent.click(screen.getByLabelText(active.name + " 有効"));
    expect(screen.queryAllByTestId("inactive-badge").length).toBe(before + 1);
    let msgs = useAppStore.getState().toasts.map((t) => t.message);
    expect(msgs).toContain(active.name + "を無効にしました。案件の商品名の候補に出なくなります");
    fireEvent.click(screen.getByLabelText(active.name + " 有効"));
    msgs = useAppStore.getState().toasts.map((t) => t.message);
    expect(msgs).toContain(active.name + "を有効にしました。案件の商品名の候補に出るようになります");
    expect(screen.queryAllByTestId("inactive-badge").length).toBe(before);
  });
});

describe("W10b-6 / W10c クイック作成の作成エラー全件表示と最初の欄へのフォーカス", () => {
  it("確度・チャネルが不足 → 両方並び、フォーカスは確度（案件名ではない）", () => {
    render(<MemoryRouter><QuickOpportunityModal householdId="c1" householdName="テスト世帯" onCreated={() => {}} onClose={() => {}} /></MemoryRouter>);
    fireEvent.change(document.getElementById("quick-opp-confidence")!, { target: { value: "" } });
    fireEvent.click(screen.getByText("作成して選択"));
    const s = screen.getByTestId("quick-opp-error-summary");
    expect(s.getAttribute("role")).toBe("alert");
    expect(s.getAttribute("aria-live")).toBe("assertive");
    expect(s.textContent).toBe("作成できません: 確度を選んでください／チャネルを選んでください");
    const conf = document.getElementById("quick-opp-confidence")!;
    const focused = document.activeElement as HTMLElement;
    expect(focused === conf || conf.contains(focused)).toBe(true);
  });
  it("案件名が空白だけだと先頭は案件名", () => {
    render(<MemoryRouter><QuickOpportunityModal householdId="c1" householdName="テスト世帯" onCreated={() => {}} onClose={() => {}} /></MemoryRouter>);
    const title = document.getElementById("quick-opp-title") as HTMLInputElement;
    fireEvent.change(title, { target: { value: "  " } });
    fireEvent.click(screen.getByText("作成して選択"));
    expect(screen.getByTestId("quick-opp-error-summary").textContent).toContain("案件名は必須です");
    expect(document.activeElement).toBe(title);
  });
});
