import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { useSalesPerfStore } from "../store";
import { ownerRanking } from "../lib/salesPerfMetrics";
import { SalesPerfPage } from "../SalesPerfPage";

describe("ownerRanking seed 既定", () => {
  it("契約のある担当者は budget>0 かつ progressRate が数値", () => {
    const { contracts, targets, filter, masters } = useSalesPerfStore.getState();
    const rows = ownerRanking(contracts, targets, filter, masters, "admin", "u1");
    expect(rows.length).toBeGreaterThan(0);
    const withContracts = rows.filter((r) => r.commission > 0);
    expect(withContracts.length).toBeGreaterThan(0);
    for (const r of withContracts) {
      expect(r.budget).toBeGreaterThan(0);
      expect(typeof r.progressRate).toBe("number");
    }
  });
});

describe("SalesPerfPage モバイル下余白", () => {
  it("コンテンツ領域に pb-24 lg:pb-4 が付く", () => {
    const html = renderToStaticMarkup(<SalesPerfPage />);
    expect(html).toContain("pb-24");
    expect(html).toContain("lg:pb-4");
  });
});
