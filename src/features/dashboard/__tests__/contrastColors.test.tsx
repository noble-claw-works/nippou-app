import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CommissionTargetCard } from "../CommissionTargetCard";
import { SalesPaceChart } from "../SalesPaceChart";

function lum(hex: string) {
  const c = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(fg: string, bg: string) {
  const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
function toHex(rgb: string) {
  if (rgb.startsWith("#")) return rgb;
  const m = rgb.match(/\d+/g)!.map(Number);
  return "#" + m.slice(0, 3).map((n) => n.toString(16).padStart(2, "0")).join("");
}
const GRAY_600 = "#4b5563";

describe("コントラスト 4.5:1 以上（朱雀 r27c S3）", () => {
  it("手数料カードの補足（対目標・合計−確定）は gray-600 以上の濃さ", () => {
    render(<CommissionTargetCard scope="personal" />);
    for (const re of [/対目標 .*（確定のみ）/, /合計 − 確定/]) {
      const el = screen.getByText(re);
      expect(el.className).toContain("text-gray-600");
      expect(el.className).not.toContain("text-gray-400");
    }
    expect(ratio(GRAY_600, "#f9fafb")).toBeGreaterThanOrEqual(4.5);
  });

  it("手数料カード 残 の文字色（達成/未達）が背景に対し 4.5:1 以上", () => {
    for (const scope of ["personal", "team", "company"] as const) {
      const { unmount } = render(<CommissionTargetCard scope={scope} />);
      const dd = screen.getByTestId("commission-remain");
      const bg = toHex(dd.parentElement!.style.backgroundColor);
      expect(ratio(toHex(dd.style.color), bg)).toBeGreaterThanOrEqual(4.5);
      unmount();
    }
  });

  it("達成ペースの副題とペース比ラベル（先行/遅れ）が 4.5:1 以上で、文字の区別も残る", () => {
    const seen = new Set<string>();
    for (const scope of ["personal", "team", "company"] as const) {
      const { unmount } = render(<SalesPaceChart scope={scope} />);
      const sub = screen.getByText(/デモ用ダミーデータ/);
      expect(sub.className).toContain("text-gray-600");
      const box = screen.getByTestId("sales-pace-status");
      const label = box.querySelector("div.font-bold") as HTMLElement;
      const bg = toHex(box.style.backgroundColor);
      expect(ratio(toHex(label.style.color), bg)).toBeGreaterThanOrEqual(4.5);
      const ahead = box.getAttribute("data-ahead") === "true";
      expect(label.textContent).toContain(ahead ? "先行" : "遅れ");
      seen.add(String(ahead));
      unmount();
    }
    expect(seen.size).toBeGreaterThan(0);
  });
});
