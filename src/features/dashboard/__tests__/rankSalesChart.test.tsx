import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RankSalesStackedBar } from "../RankSalesStackedBar";
import { RANKS, isForecastMonthIndex } from "../rankSalesDummy";

function contrast(hex: string): number {
  const ch = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  const L = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  return 1.05 / (L + 0.05);
}

describe("RankSalesStackedBar", () => {
  it("凡例は S,A,B,C の順で、12月〜3月は見込みの注記が出る", () => {
    render(<RankSalesStackedBar scope="personal" />);
    const legend = screen.getByTestId("rank-sales-legend").textContent ?? "";
    const idx = ["Sランク", "Aランク", "Bランク", "Cランク"].map((l) => legend.indexOf(l));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(screen.getByTestId("rank-sales-forecast-note").textContent).toContain("12月〜3月は見込み");
  });

  it("RANKS は S,A,B,C 順・全色が白地で 3:1 以上", () => {
    expect(RANKS.map((r) => r.key)).toEqual(["S", "A", "B", "C"]);
    RANKS.forEach((r) => expect(contrast(r.color)).toBeGreaterThanOrEqual(3));
  });

  it("12月以降（index 8〜）が見込み", () => {
    expect(isForecastMonthIndex(7)).toBe(false);
    expect(isForecastMonthIndex(8)).toBe(true);
  });
});
