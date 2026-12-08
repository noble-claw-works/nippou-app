// activeOpportunityHint.test.ts — (e) 同世帯の進行中案件の案内判定
import { describe, it, expect } from "vitest";
import { findActiveOpportunityHints } from "../utils/activeOpportunityHint";
import type { Opportunity } from "../types";

const mk = (id: string, over: Partial<Opportunity>): Opportunity =>
  ({
    id, householdId: "h1", ownerId: "u1", title: id, stage: "proposed", status: "open",
    targetPersonIds: ["p1"], productCategories: [], proposalProducts: [], stageHistory: [], tasks: [],
    ...over,
  }) as unknown as Opportunity;

const prod = (insurerId: string, person: string) =>
  ({ id: "x" + insurerId + person, insurer: "社", insurerId, insuredPersonId: person }) as never;

describe("findActiveOpportunityHints", () => {
  it("世帯未選択なら空、成立・失注は除外、他世帯は除外", () => {
    const opps = [
      mk("a", {}),
      mk("won", { stage: "issued", status: "won" }),
      mk("lost", { stage: "lost", status: "lost" }),
      mk("other", { householdId: "h2" }),
    ];
    expect(findActiveOpportunityHints(opps, undefined)).toEqual([]);
    expect(findActiveOpportunityHints(opps, "h1").map((h) => h.opp.id)).toEqual(["a"]);
  });
  it("同一対象者かつ同一保険会社の商品を持つ案件だけ強調され先頭に並ぶ", () => {
    const opps = [
      mk("plain", { proposalProducts: [prod("ic_1", "p1")] }),
      mk("hit", { proposalProducts: [prod("ic_16", "p1")] }),
      mk("otherPerson", { proposalProducts: [prod("ic_16", "p2")] }),
    ];
    const hints = findActiveOpportunityHints(opps, "h1", { targetPersonIds: ["p1"], insurers: [{ insurerId: "ic_16" }] });
    expect(hints.map((h) => [h.opp.id, h.highlight])).toEqual([["hit", true], ["plain", false], ["otherPerson", false]]);
  });
  it("下書きに保険会社が無ければ強調しない", () => {
    const opps = [mk("a", { proposalProducts: [prod("ic_16", "p1")] })];
    expect(findActiveOpportunityHints(opps, "h1", { targetPersonIds: ["p1"], insurers: [] })[0].highlight).toBe(false);
  });
});
