import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ReadOnlyTimelineColumn } from "../components/report/ReadOnlyTimeline/ReadOnlyTimelineColumn";
import { maxHeightBeforeNext } from "../components/report/ReadOnlyTimeline/helpers";
import { HOUR_PX } from "../components/timeline/DragAndChip";
import type { TimeBlock } from "../types";

const mk = (id: string, startTime: string, endTime: string, extra: Partial<TimeBlock> = {}): TimeBlock => ({
  id, reportId: "r1", type: "other", startTime, endTime, title: id, memo: "",
  isPlanned: false, isActual: true, attachments: [], ...extra,
});
const renderCol = (blocks: TimeBlock[]) =>
  render(<ReadOnlyTimelineColumn blocks={blocks} customers={[]} kind="actual" onSelectBlock={() => {}} />);
const px = (el: HTMLElement, k: "top" | "height") => parseFloat(el.style[k]);

describe("狭いレーンの高さ上限", () => {
  it("(a) 次の全幅ブロックに食い込まず、詰めた表示で時刻とタイトルが出る", () => {
    renderCol([
      mk("a", "15:10", "15:10", { title: "ステージ変更" }),
      mk("b", "15:10", "15:40", { title: "商談報告" }),
      mk("c", "15:40", "16:40", { title: "次の予定" }),
    ]);
    const next = screen.getByRole("button", { name: /次の予定/ });
    const narrow = screen.getAllByTestId("block-bar-narrow");
    expect(narrow).toHaveLength(2);
    for (const n of narrow) {
      expect(px(n, "top") + px(n, "height")).toBeLessThanOrEqual(px(next, "top") - 4);
      expect(px(n, "height")).toBeLessThan(40);
      expect(n.className).toContain("py-0.5");
    }
    expect(screen.getByText("15:10–15:40")).toBeTruthy();
    expect(screen.getByText("商談報告").className).toContain("line-clamp-1");
    expect(screen.getByText("ステージ変更")).toBeTruthy();
  });
  it("(b) 後続がなければ従来どおり 44px", () => {
    renderCol([mk("a", "15:10", "15:40"), mk("b", "15:10", "15:40")]);
    for (const n of screen.getAllByTestId("block-bar-narrow")) {
      expect(px(n, "height")).toBe(44);
      expect(n.className).toContain("py-1");
    }
  });
  it("(c) maxHeightBeforeNext", () => {
    const a = mk("a", "15:10", "15:40");
    expect(maxHeightBeforeNext(a, [a])).toBeUndefined();
    expect(maxHeightBeforeNext(a, [a, mk("b", "15:10", "16:00")])).toBeUndefined();
    const gap = (30 / 60) * HOUR_PX - 4;
    expect(maxHeightBeforeNext(a, [a, mk("c", "15:40", "16:00"), mk("d", "17:00", "18:00")])).toBeCloseTo(gap);
  });
});
