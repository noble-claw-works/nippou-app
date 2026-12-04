// 朱雀 r12k2 S2: 表示枠(6:00〜22:30)の外の時刻(深夜 02:53 のステージ変更)が枠の上にはみ出し、
// 上の「商談報告まだですか？」カードの下に隠れた。描画位置を枠の端に寄せる。
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { visualRange, DAY_START, DAY_END } from "../components/timeline/DragAndChip";
import { BlockBar } from "../components/report/ReadOnlyTimeline/BlockBar";
import type { TimeBlock } from "../types";

describe("visualRange", () => {
  it("枠より前は DAY_START に寄せる", () => {
    const r = visualRange(2 * 60 + 53, 2 * 60 + 53);
    expect(r.start).toBe(DAY_START);
    expect(r.end).toBe(DAY_START);
  });
  it("枠より後は最後の30分に寄せる", () => {
    const r = visualRange(23 * 60 + 30, 23 * 60 + 45);
    expect(r.start).toBe(DAY_END - 30);
    expect(r.end).toBe(DAY_END);
  });
  it("枠内はそのまま", () => {
    expect(visualRange(9 * 60, 10 * 60)).toEqual({ start: 540, end: 600 });
  });
});

describe("BlockBar 枠外の時刻", () => {
  it("02:53 のブロックは top が負にならず、時刻の文字は 02:53 のまま", () => {
    const block = {
      id: "b1",
      reportId: "r1",
      type: "other",
      startTime: "02:53",
      endTime: "02:53",
      title: "ステージ変更: 提案→修正",
      isActual: true,
      timeUnspecified: true,
    } as unknown as TimeBlock;
    render(<BlockBar block={block} onSelect={() => {}} />);
    const btn = screen.getByRole("button", { name: /02:53から02:53/ });
    expect(parseFloat(btn.style.top)).toBeGreaterThanOrEqual(0);
  });
});
