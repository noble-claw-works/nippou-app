import { describe, it, expect } from "vitest";
import { SALES_TARGETS } from "../data/seed/sales";
import { POLICIES } from "../data/seed/policies-2";
import { calcAchievement } from "../utils/salesMetrics";

const MONTHS = ["2026-04","2026-05","2026-06","2026-07","2026-08","2026-09","2026-10","2026-11","2026-12","2027-01","2027-02","2027-03"];
const OWNERS: [string, string[]][] = [
  ["individual", ["u1","u2","u3","u4","u7","u8","u9","u10","u11"]],
  ["team", ["t1","t2","t3"]],
];
const MEMBERS: Record<string, string[]> = { t1:["u1","u3","u4"], t2:["u2","u7","u8"], t3:["u9","u10","u11"] };

describe("月別ダミー(2026年度)", () => {
  it("4〜3月の12か月すべてに月目標があり「未設定」にならない", () => {
    for (const [scope, ids] of OWNERS)
      for (const id of ids)
        for (const m of MONTHS)
          expect(SALES_TARGETS.some(t => t.scope === scope && t.ownerId === id && t.periodType === "monthly" && t.period === m), `${id} ${m}`).toBe(true);
  });
  it("1〜3月(2027年)は実績0", () => {
    for (const ids of Object.values(MEMBERS))
      for (const m of MONTHS.slice(9)) {
        const a = calcAchievement(POLICIES, ids, "monthly", m);
        expect(a.policyCount).toBe(0);
        expect(a.premium).toBe(0);
      }
  });
  it("4〜11月は実績あり、未達・達成・超過が混在する", () => {
    const rates: number[] = [];
    for (const m of MONTHS.slice(0, 8)) {
      const t = SALES_TARGETS.find(x => x.scope === "team" && x.ownerId === "t1" && x.period === m)!;
      const a = calcAchievement(POLICIES, MEMBERS.t1, "monthly", m);
      expect(a.policyCount).toBeGreaterThan(0);
      rates.push(a.policyCount / t.targetPolicyCount);
    }
    expect(rates.some(r => r < 0.7)).toBe(true);
    expect(rates.some(r => r >= 1)).toBe(true);
  });
});
