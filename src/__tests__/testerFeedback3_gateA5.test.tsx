// testerFeedback3_gateA5.test.tsx — KPT3 再検査 r4 指摘（S3-1 仮世帯主案内 / S3-2 付帯タスク列幅 / S3-3(d) 一覧の契約者）
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { findPlaceholderHead, isPlaceholderHead } from "../utils/householdPlaceholder";
import { opportunityContractorId } from "../utils/opportunityContractor";
import { PersonsSection } from "../pages/HouseholdDetailPage/PersonsSection";
import { ProductsTab } from "../pages/OpportunityDetailPage/ProductsTab";
import type { Opportunity, Person } from "../types";

const person = (o: Partial<Person>): Person => ({
  id: "p1", householdId: "h1", name: "柳川 理菜", relation: "head", memo: "",
  createdAt: "", updatedAt: "", ...o,
});
const hh = { name: "柳川 理菜" };
const noop = () => {};

describe("S3-1 仮世帯主の案内が条件解消で消える", () => {
  it("旧データ（氏名未確認・世帯名と同名）は従来どおり仮世帯主", () => {
    expect(isPlaceholderHead(person({}), hh)).toBe(true);
    expect(findPlaceholderHead([person({})], hh)?.id).toBe("p1");
  });
  it("画面で氏名を入力・確認した世帯主は、世帯名と同名でも仮扱いしない", () => {
    expect(isPlaceholderHead(person({ nameConfirmed: true }), hh)).toBe(false);
    render(
      <PersonsSection persons={[person({ nameConfirmed: true })]} household={hh}
        onRename={noop} onAdd={noop} onEdit={noop} onDelete={noop} />,
    );
    expect(screen.queryByText(/仮の世帯主です/)).toBeNull();
  });
  it("別の世帯員を世帯主として保存したら案内を出さない", () => {
    const persons = [person({}), person({ id: "p2", name: "柳川 佑太", nameConfirmed: true })];
    expect(findPlaceholderHead(persons, hh)).toBeUndefined();
    render(
      <PersonsSection persons={persons} household={hh}
        onRename={noop} onAdd={noop} onEdit={noop} onDelete={noop} />,
    );
    expect(screen.queryByText(/仮の世帯主です/)).toBeNull();
  });
  it("仮世帯主の氏名を直した（世帯名と別名）ら案内は消える", () => {
    expect(findPlaceholderHead([person({ name: "柳川 一郎" })], hh)).toBeUndefined();
  });
});

const opp = (o: Partial<Opportunity>): Opportunity =>
  ({
    id: "o1", householdId: "h1", title: "t", stage: "first_consult", ownerId: "u1",
    proposalProducts: [], tasks: [], createdAt: "", updatedAt: "", ...o,
  }) as unknown as Opportunity;

describe("S3-2 商品付帯タスクを下段に回す", () => {
  it("基本情報と付帯タスクを縦積み（2列グリッドにしない）", () => {
    const o = opp({
      proposalProducts: [{ id: "pp1", insurer: "FWD生命", category: "life", productName: "収入保障" } as never],
      tasks: [{ id: "t1", scope: "product", productId: "pp1", title: "告知書の回収", done: false } as never],
    });
    render(<ProductsTab opp={o} persons={[]} onAdd={noop} onEdit={noop} onDelete={noop} />);
    const body = screen.getByTestId("pp-body");
    expect(body.className).not.toMatch(/grid-cols-2/);
    expect(body.contains(screen.getByTestId("pp-tasks"))).toBe(true);
    expect(screen.getByText("告知書の回収").className).toMatch(/min-w-0/);
  });
});

describe("S3-3(d) 一覧の契約者", () => {
  it("案件本体に契約者が無ければ提案商品の契約者を使う", () => {
    expect(opportunityContractorId({ contractorPersonId: undefined, proposalProducts: [{ contractorPersonId: undefined }, { contractorPersonId: "p9" }] as never })).toBe("p9");
  });
  it("案件本体の契約者を優先する", () => {
    expect(opportunityContractorId({ contractorPersonId: "p1", proposalProducts: [{ contractorPersonId: "p9" }] as never })).toBe("p1");
  });
  it("どちらも無ければ undefined", () => {
    expect(opportunityContractorId({ proposalProducts: [] } as never)).toBeUndefined();
  });
});
