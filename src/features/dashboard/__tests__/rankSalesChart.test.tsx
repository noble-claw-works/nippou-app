import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { RankSalesStackedBar } from "../RankSalesStackedBar";
import { RANKS, CONTRACT, STACK_ORDER, X_AXIS_INTERVAL, formatMonthTick, getRankSalesData, isForecastMonthIndex } from "../rankSalesDummy";
import { getSalesPaceSeries } from "../salesPaceDummy";

vi.mock("recharts", async () => {
  const React = await import("react");
  const actual = await vi.importActual<typeof import("recharts")>("recharts");
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactElement }) =>
      React.cloneElement(children, { width: 600, height: 300 } as object),
  };
});

const SCOPES = ["personal", "team", "company"] as const;

function contrast(hex: string): number {
  const ch = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  const L = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  return 1.05 / (L + 0.05);
}

describe("RankSalesStackedBar", () => {
  it("凡例は 契約,S,A,B,C の順で、1月〜3月は見込みの注記が出る", () => {
    render(<RankSalesStackedBar scope="personal" />);
    const legend = screen.getByTestId("rank-sales-legend").textContent ?? "";
    const idx = ["契約", "Sランク", "Aランク", "Bランク", "Cランク"].map((l) => legend.indexOf(l));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(screen.getByTestId("rank-sales-forecast-note").textContent).toContain("1月〜3月は見込み（12月は20日まで確定");
  });

  it("積み上げ順は C,B,A,S,契約（契約が最上段）", () => {
    expect(STACK_ORDER.map((r) => r.key)).toEqual(["C", "B", "A", "S", "contract"]);
  });

  it("契約の色は白地 3:1 以上で S〜C と別色", () => {
    expect(contrast(CONTRACT.color)).toBeGreaterThanOrEqual(3);
    RANKS.forEach((r) => expect(r.color).not.toBe(CONTRACT.color));
  });

  it.each(SCOPES)("%s: 4〜12月の契約=目標達成ペースの月次確定、1〜3月は契約0", (scope) => {
    const d = getRankSalesData(scope);
    const pace = getSalesPaceSeries(scope);
    d.forEach((m, i) => {
      if (isForecastMonthIndex(i)) {
        expect(m.contract).toBe(0);
        expect(m.S + m.A + m.B + m.C).toBeGreaterThan(0);
      } else {
        expect(m.contract).toBe(pace[i].monthly);
      }
    });
  });

  it.each(SCOPES)("%s: 二重計上なし（月合計=契約+S〜C、未契約は契約の2割以下）", (scope) => {
    getRankSalesData(scope).forEach((m, i) => {
      const un = m.S + m.A + m.B + m.C;
      expect(m.uncontracted).toBe(un);
      expect(m.total).toBe(m.contract + un);
      if (!isForecastMonthIndex(i) && i !== 8) expect(un).toBeLessThanOrEqual(m.contract * 0.2);
    });
  });

  it("RANKS は S,A,B,C 順・全色が白地で 3:1 以上", () => {
    expect(RANKS.map((r) => r.key)).toEqual(["S", "A", "B", "C"]);
    RANKS.forEach((r) => expect(contrast(r.color)).toBeGreaterThanOrEqual(3));
  });

  it("1月以降（index 9〜）が見込み・12月（index 8）は確定あり＋残りの見込み", () => {
    expect(isForecastMonthIndex(8)).toBe(false);
    expect(isForecastMonthIndex(9)).toBe(true);
    for (const sc of SCOPES) {
      const dec = getRankSalesData(sc)[8];
      expect(dec.contract).toBeGreaterThan(0);
      expect(dec.uncontracted).toBeGreaterThan(0);
    }
  });

  it("見込みの見本は 契約・S・A・B・C の色の淡色の四角", () => {
    render(<RankSalesStackedBar scope="personal" />);
    const sw = screen.getByTestId("rank-sales-forecast-swatch");
    const boxes = Array.from(sw.querySelectorAll<HTMLElement>("[data-swatch]"));
    expect(boxes.map((b) => b.dataset.swatch)).toEqual(["contract", "S", "A", "B", "C"]);
    boxes.forEach((b, i) => {
      const r = [CONTRACT, ...RANKS][i];
      expect(b.style.opacity).toBe("0.35");
      expect(b.style.backgroundColor).not.toBe("");
      expect(b.style.backgroundColor).not.toBe("gray");
      expect(r.key).toBe(b.dataset.swatch);
    });
  });

  it("X 軸は 12 か月すべてのラベルを出す", () => {
    const { container } = render(<RankSalesStackedBar scope="personal" />);
    const ticks = container.querySelectorAll(".recharts-xAxis .recharts-cartesian-axis-tick");
    expect(ticks.length).toBe(12);
    expect(X_AXIS_INTERVAL).toBe(0);
    expect(formatMonthTick("4月", true)).toBe("4");
    expect(formatMonthTick("12月", true)).toBe("12");
    expect(formatMonthTick("4月", false)).toBe("4月");
  });
});
