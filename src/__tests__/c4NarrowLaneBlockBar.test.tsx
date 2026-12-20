import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ReadOnlyTimelineColumn } from "../components/report/ReadOnlyTimeline/ReadOnlyTimelineColumn";
import type { TimeBlock } from "../types";

const mk = (id: string, startTime: string, endTime: string, extra: Partial<TimeBlock> = {}): TimeBlock => ({
  id, reportId: "r1", type: "other", startTime, endTime, title: id, memo: "",
  isPlanned: false, isActual: true, attachments: [], ...extra,
});
const renderCol = (blocks: TimeBlock[]) =>
  render(<ReadOnlyTimelineColumn blocks={blocks} customers={[]} kind="actual" onSelectBlock={() => {}} />);

describe("狭いレーンの BlockBar", () => {
  it("重なる2件: タイトルと完全な時刻が出て、チップは出ず、aria-label/title に全文", () => {
    renderCol([
      mk("a", "15:10", "15:40", { title: "ステージ変更" }),
      mk("b", "15:10", "15:40", { title: "商談報告", timeUnspecified: true }),
    ]);
    expect(screen.getAllByText("15:10–15:40")).toHaveLength(2);
    expect(screen.getByText("ステージ変更")).toBeTruthy();
    expect(screen.getByText("商談報告")).toBeTruthy();
    expect(screen.queryByTestId("time-unspecified")).toBeNull();
    const b = screen.getByRole("button", { name: /商談報告/ });
    expect(b.getAttribute("aria-label")).toContain("時刻未指定");
    expect(b.getAttribute("aria-label")).toContain("15:10から15:40");
    expect(b.getAttribute("title")).toContain("時刻未指定");
    expect(b.getAttribute("title")).toContain("15:10–15:40");
    expect(b.getAttribute("title")).toContain("商談報告");
  });
  it("1レーン時は従来どおり時刻未指定チップが出る", () => {
    renderCol([mk("x", "09:00", "10:00", { title: "朝", timeUnspecified: true })]);
    expect(screen.getByTestId("time-unspecified")).toBeTruthy();
    expect(screen.queryByTestId("block-bar-narrow")).toBeNull();
  });
});
