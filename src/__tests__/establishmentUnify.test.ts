// 始期日=成立日 統一（2026-12-22 主上確定）: 表示ラベル切替・旧データ正規化・「式日」誤字の固定
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { Opportunity, ProposalProduct } from "../types";
import { establishmentLabel, establishmentLabelForProducts } from "../utils/establishmentLabel";
import { productDateFields, moveOppContractDatesToProducts, productDate } from "../utils/productDates";
import { opportunityOutcome } from "../utils/opportunityOutcome";
import { milestoneToEstablished } from "../features/salesPerf/lib/contractAdapter";

const D = "2026-12-01";
const prod = (id: string, category: ProposalProduct["productCategory"], ms?: ProposalProduct["milestones"]): ProposalProduct =>
  ({ id, productCategory: category, productName: id, insurer: "X", insuredPersonId: "p1", monthlyPremium: 1, memo: "", ...(ms ? { milestones: ms } : {}) }) as ProposalProduct;
const opp = (products: ProposalProduct[], extra: Partial<Opportunity> = {}): Opportunity =>
  ({ id: "o1", householdId: "c1", ownerId: "u1", title: "t", stage: "first_consult", status: "open", targetPersonIds: ["p1"],
    productCategories: [], proposalProducts: products, needsAnalysisDone: false, illustrationProvided: false, tags: [], memo: "",
    stageHistory: [], createdAt: D, updatedAt: D, ...extra }) as unknown as Opportunity;

describe("establishmentLabel", () => {
  it("損保（auto/fire/liability）→始期日", () => {
    for (const c of ["auto", "fire", "liability"]) expect(establishmentLabel([c])).toBe("始期日");
    expect(establishmentLabel(["auto", "fire"])).toBe("始期日");
  });
  it("生保系→成立日 / 空→成立日", () => {
    expect(establishmentLabel(["life"])).toBe("成立日");
    expect(establishmentLabel([])).toBe("成立日");
  });
  it("混在→成立日/始期日", () => {
    expect(establishmentLabel(["life", "auto"])).toBe("成立日/始期日");
    expect(establishmentLabelForProducts([prod("a", "life"), prod("b", "fire")])).toBe("成立日/始期日");
  });
  it("productDateFields は establishedDate の見出しだけ切り替える", () => {
    const f = (c: string[]) => productDateFields(c).find((x) => x.key === "establishedDate")!.label;
    expect(f(["auto"])).toBe("始期日");
    expect(f(["life"])).toBe("成立日");
    expect(f([])).toBe("成立日");
  });
});

describe("旧 inceptionDate の正規化（読込時）", () => {
  it("案件 milestones の inceptionDate だけ → 商品の establishedDate に移り、成約になる", () => {
    const o = moveOppContractDatesToProducts(opp([prod("a", "auto")], { milestones: { inceptionDate: D } }));
    expect(o.milestones?.inceptionDate).toBeUndefined();
    expect(productDate(o.proposalProducts![0], "establishedDate")).toBe(D);
    expect(opportunityOutcome(o)).toBe("won");
  });
  it("商品 milestones の inceptionDate も establishedDate に移る。両方あれば establishedDate 優先", () => {
    const o = moveOppContractDatesToProducts(opp([
      prod("a", "auto", { inceptionDate: D }),
      prod("b", "auto", { inceptionDate: "2027-01-01", establishedDate: D }),
    ]));
    expect(o.proposalProducts![0].milestones?.establishedDate).toBe(D);
    expect(o.proposalProducts![1].milestones?.establishedDate).toBe(D);
    expect(o.proposalProducts!.every((p) => p.milestones?.inceptionDate === undefined)).toBe(true);
  });
  it("営業実績アダプタは establishedDate だけを見る", () => {
    expect(milestoneToEstablished({ establishedDate: D })).toBe(D);
  });
});

describe("「式日」誤字が src に無いこと", () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) => {
      const p = join(dir, n);
      if (statSync(p).isDirectory()) return walk(p);
      return /\.(ts|tsx)$/.test(n) && !n.endsWith("establishmentUnify.test.ts") ? [p] : [];
    });
  it("grep: 式日 0件", () => {
    const hits = walk(join(__dirname, "..")).filter((f) => readFileSync(f, "utf8").includes("式日"));
    expect(hits).toEqual([]);
  });
});

