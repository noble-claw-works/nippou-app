// G-A: G2 修正ステージ / テンプレ / G4 下書き / G6 契約者既定
import { describe, it, expect } from "vitest";
import type { Opportunity, ProposalProduct } from "../types";
import { OPPORTUNITIES } from "../data/seed/opportunities";
import { TASK_TEMPLATES } from "../data/seed/sales";
import {
  effectiveStage,
  latestRevisionDate,
  STAGE_ORDER_7,
  tabOf,
} from "../utils/opportunityStage";
import { mergeSeedTemplatesById } from "../store/_internal/constants";
import { generateTasksOnProductAdded } from "../utils/taskGenerator";
import {
  validateProposalProduct,
  normalizeDraftFlag,
  premiumLabel,
  emptyProposalProduct,
} from "../components/opportunity/proposalProductMeta";
import {
  defaultContractorId,
  backfillProposalContractors,
} from "../utils/migrations/proposalContractor";

const base = OPPORTUNITIES[0];
const opp = (ms: Record<string, string>, extra: Partial<Opportunity> = {}): Opportunity =>
  ({ ...base, proposals: undefined, stage: "lead", milestones: ms, ...extra }) as Opportunity;

describe("G2 revising stage", () => {
  it("STAGE_ORDER に revising が proposed の次", () => {
    const i = STAGE_ORDER_7.indexOf("proposed");
    expect(STAGE_ORDER_7[i + 1]).toBe("revising");
  });
  it("修正日が提案日より後 → revising", () => {
    const o = opp({ proposalDate: "2026-01-01", revisionDate: "2026-01-10" });
    expect(effectiveStage(o)).toBe("revising");
    expect(tabOf(o)).toBe("revising");
  });
  it("同日は revising 優先", () => {
    expect(effectiveStage(opp({ proposalDate: "2026-01-01", revisionDate: "2026-01-01" }))).toBe("revising");
  });
  it("修正日が提案日より前 → proposed", () => {
    expect(effectiveStage(opp({ proposalDate: "2026-02-01", revisionDate: "2026-01-01" }))).toBe("proposed");
  });
  it("申込日があれば contract_pending が優先", () => {
    expect(
      effectiveStage(opp({ proposalDate: "2026-01-01", revisionDate: "2026-01-10", applicationDate: "2026-01-20" })),
    ).toBe("contract_pending");
  });
  it("提案日なし・修正日のみでも revising", () => {
    expect(effectiveStage(opp({ revisionDate: "2026-01-10" }))).toBe("revising");
  });
  it("latestRevisionDate: 最新ラウンドの revisedDate", () => {
    const o = opp({}, {
      proposals: [
        { id: "a", proposalDate: "2026-01-01", revisedDate: "2026-01-05" },
        { id: "b", proposalDate: "2026-02-01" },
      ],
    } as unknown as Partial<Opportunity>);
    expect(latestRevisionDate(o)).toBeUndefined();
  });
  it("Q1: seed のうち修正タブへ移る件数（ログ）", () => {
    const moved = OPPORTUNITIES.filter((o) => effectiveStage(o) === "revising");
    console.log("Q1 revising count:", moved.length, "/", OPPORTUNITIES.length);
    expect(moved.length).toBeGreaterThanOrEqual(0);
  });
});

describe("G2 テンプレ追加", () => {
  it("seed に 2 件、全カテゴリ・product_added", () => {
    for (const id of ["tmpl_p_policy_collect", "tmpl_p_policy_review"]) {
      const t = TASK_TEMPLATES.find((x) => x.id === id)!;
      expect(t.trigger).toBe("product_added");
      expect(t.productCategories).toBeNull();
    }
  });
  it("mergeSeedTemplatesById は冪等で既存を上書きしない", () => {
    const stored = TASK_TEMPLATES.filter((t) => !t.id.startsWith("tmpl_p_policy"));
    const once = mergeSeedTemplatesById(stored, TASK_TEMPLATES);
    expect(once.length).toBe(TASK_TEMPLATES.length);
    expect(mergeSeedTemplatesById(once, TASK_TEMPLATES)).toBe(once);
    const edited = [{ ...stored[0], title: "編集済" }, ...stored.slice(1)];
    expect(mergeSeedTemplatesById(edited, TASK_TEMPLATES)[0].title).toBe("編集済");
  });
  it("商品追加でタスクが生成される", () => {
    const pp = { id: "p1", productCategory: "life", productName: "x", insurer: "y", insuredPersonId: "", monthlyPremium: 1 } as ProposalProduct;
    const titles = generateTasksOnProductAdded(base, pp, TASK_TEMPLATES, "2026-12-01").map((t) => t.title);
    expect(titles).toContain("証券回収（既契約）");
    expect(titles).toContain("ポリシーレビュー");
  });
});

describe("G4 下書き商品", () => {
  const draft = { ...emptyProposalProduct(), productName: "A", insurer: "B", contractorPersonId: "p1" };
  it("通常は保険料必須", () => {
    expect(validateProposalProduct(draft).monthlyPremium).toBeTruthy();
  });
  it("isDraft は保険料必須を免除、他の必須は維持", () => {
    expect(validateProposalProduct({ ...draft, isDraft: true })).toEqual({});
    expect(validateProposalProduct({ ...draft, isDraft: true, productName: "" }).productName).toBeTruthy();
  });
  it("保険料が入れば isDraft は自動で false", () => {
    expect(normalizeDraftFlag({ ...draft, isDraft: true, monthlyPremium: 500 }).isDraft).toBe(false);
    expect(normalizeDraftFlag({ ...draft, isDraft: true }).isDraft).toBe(true);
  });
  it("ラベルは保険料未確定", () => {
    expect(premiumLabel({ monthlyPremium: 0, isDraft: true })).toBe("保険料未確定");
  });
});

describe("G6 契約者既定", () => {
  const persons = [
    { id: "a", householdId: "h" },
    { id: "b", householdId: "h", isContractor: true },
  ];
  const customers = [{ id: "h", headPersonId: "a" }];
  it("isContractor 先頭 → 世帯主の順", () => {
    expect(defaultContractorId({ householdId: "h" }, customers, persons)).toBe("b");
    expect(defaultContractorId({ householdId: "h" }, customers, [persons[0]])).toBe("a");
    expect(defaultContractorId({ householdId: "h", contractorPersonId: "z" }, customers, persons)).toBe("z");
  });
  it("backfill は isContractor を使う", () => {
    const o = { ...base, householdId: "h", contractorPersonId: undefined, proposalProducts: [{ id: "p", productName: "n" }] } as unknown as Opportunity;
    expect(backfillProposalContractors([o], customers, persons)[0].proposalProducts![0].contractorPersonId).toBe("b");
  });
});
