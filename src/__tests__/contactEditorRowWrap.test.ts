// 朱雀 r15b C1: 接触記録の行で、メモ欄が行の右端を超えて削除ボタンが見切れないこと
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const src = readFileSync(
  resolve(__dirname, "../pages/RenewalDetailPage/ContactEditor.tsx"),
  "utf8",
);

describe("ContactEditor の行が枠からはみ出さない", () => {
  it("横並びの行は折り返せる", () => {
    expect(src).toContain("sm:flex-row sm:flex-wrap");
  });
  it("メモ欄は縮められ、最小幅を持つ", () => {
    expect(src).toMatch(/flex-1 min-w-0 sm:min-w-\[8rem\][^"]*"\s*aria-label="メモ"/);
  });
  it("削除ボタンは縮まない", () => {
    expect(src).toMatch(/shrink-0[^"]*"\s*aria-label="行を削除"/);
  });
});
