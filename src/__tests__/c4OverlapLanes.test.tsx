import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { assignBlockLanes, laneStyle } from "../utils/blockLanes";
import { ReadOnlyTimelineColumn } from "../components/report/ReadOnlyTimeline/ReadOnlyTimelineColumn";
import type { TimeBlock } from "../types";

const mk = (id: string, startTime: string, endTime: string, extra: Partial<TimeBlock> = {}): TimeBlock => ({
  id,
  reportId: "r1",
  type: "other",
  startTime,
  endTime,
  title: id,
  memo: "",
  isPlanned: false,
  isActual: true,
  attachments: [],
  ...extra,
});

describe("assignBlockLanes", () => {
  it("15:10–15:10 と 15:10–15:40 は別レーン", () => {
    const m = assignBlockLanes([mk("a", "15:10", "15:10"), mk("b", "15:10", "15:40")]);
    expect(m.get("a")).toEqual({ lane: 0, laneCount: 2 });
    expect(m.get("b")).toEqual({ lane: 1, laneCount: 2 });
  });
  it("重ならないものは 1 レーン全幅", () => {
    const m = assignBlockLanes([mk("a", "09:00", "10:00"), mk("b", "10:00", "11:00"), mk("c", "15:10", "15:10")]);
    for (const id of ["a", "b", "c"]) expect(m.get(id)).toEqual({ lane: 0, laneCount: 1 });
    expect(laneStyle(m.get("a"))).toEqual({ left: "4px", right: "4px" });
  });
  it("長さ0は最低 30 分の占有とみなす（15:10 と 15:20 は重なり、15:40 は重ならない）", () => {
    const m = assignBlockLanes([mk("a", "15:10", "15:10"), mk("b", "15:40", "16:00")]);
    expect(m.get("a")!.laneCount).toBe(1);
    const n = assignBlockLanes([mk("a", "15:10", "15:10"), mk("b", "15:20", "16:00")]);
    expect(n.get("a")!.laneCount).toBe(2);
  });
  it("3 つ重なりは 3 レーン", () => {
    const m = assignBlockLanes([mk("a", "15:10", "15:10"), mk("b", "15:10", "15:40"), mk("c", "15:20", "16:00")]);
    expect([...m.values()].map((v) => v.lane).sort()).toEqual([0, 1, 2]);
    expect([...m.values()].every((v) => v.laneCount === 3)).toBe(true);
  });
  it("レーンは再利用される（a と c は同レーン、b は別）", () => {
    const m = assignBlockLanes([mk("a", "09:00", "10:00"), mk("b", "09:30", "10:30"), mk("c", "10:00", "10:30")]);
    expect(m.get("a")!.lane).toBe(0);
    expect(m.get("b")!.lane).toBe(1);
    expect(m.get("c")!.lane).toBe(0);
    expect(m.get("c")!.laneCount).toBe(2);
  });
});

describe("描画: 重なるブロックが横に並ぶ", () => {
  it("既存データ（長さ0 + 時刻なし実績）が別の left で描かれる", () => {
    render(
      <ReadOnlyTimelineColumn
        blocks={[
          mk("stage", "15:10", "15:10", { title: "ステージ変更" }),
          mk("unspec", "15:10", "15:40", { title: "商談報告", timeUnspecified: true }),
        ]}
        customers={[]}
        kind="actual"
        onSelectBlock={() => {}}
      />,
    );
    const a = screen.getByRole("button", { name: /ステージ変更/ });
    const b = screen.getByRole("button", { name: /商談報告/ });
    expect(a.style.left).not.toBe(b.style.left);
    expect(a.style.width).toContain("50%");
    expect(b.style.width).toContain("50%");
  });
  it("重ならないブロックは従来どおり全幅", () => {
    render(
      <ReadOnlyTimelineColumn
        blocks={[mk("x", "09:00", "10:00", { title: "朝" }), mk("y", "11:00", "12:00", { title: "昼" })]}
        customers={[]}
        kind="actual"
        onSelectBlock={() => {}}
      />,
    );
    const a = screen.getByRole("button", { name: /朝/ });
    expect(a.style.left).toBe("4px");
    expect(a.style.right).toBe("4px");
  });
});
