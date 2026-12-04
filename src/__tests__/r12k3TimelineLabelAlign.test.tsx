// 朱雀 r12k3 K2 S2: 時刻目盛りの列と各列の本体が同じ行に並び、
// 列ヘッダー(と実績の未解禁バナー)が本体の上端を押し下げないこと
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { TimelinePanel } from "../components/today/TimelinePanel";

/* eslint-disable @typescript-eslint/no-explicit-any */
const dnc: any = {
  dragState: null,
  chipVisible: false,
  onTimelineMouseDown: () => {},
  onTimelineTouchStart: () => {},
  cancelDrag: () => {},
};

const report: any = {
  id: "r1",
  userId: "u1",
  date: "2026-12-04",
  status: "draft",
  blocks: [
    {
      id: "b1",
      reportId: "r1",
      type: "meeting",
      startTime: "09:00",
      endTime: "09:00",
      timeUnspecified: true,
      title: "案件作成: テスト",
      memo: "",
      isPlanned: false,
      isActual: true,
      attachments: [],
    },
  ],
};

function renderPanel(isMobile: boolean) {
  return render(
    <TimelinePanel
      report={report}
      blockDragState={null}
      startDrag={() => {}}
      plannedDnC={dnc}
      actualDnC={dnc}
      isMobile={isMobile}
      plannedRef={createRef<HTMLDivElement>()}
      actualRef={createRef<HTMLDivElement>()}
      onOpenBlock={() => {}}
      onActualize={() => {}}
      onPlannedChipSelected={() => {}}
      onPlannedDragWithoutType={() => {}}
      onActualChipSelected={() => {}}
      onActualDragWithoutType={() => {}}
      isActualEnabled={false}
      canDragActual={true}
    />,
  );
}

describe("r12k3 目盛りとブロックの上端そろえ", () => {
  for (const isMobile of [false, true]) {
    it(`${isMobile ? "モバイル" : "PC"}: 9:00 の目盛りとブロックが同じ行にあり、その行に列ヘッダー・バナーが無い`, () => {
      const { container } = renderPanel(isMobile);
      const block = container.querySelector('[data-block="true"]') as HTMLElement;
      expect(block).toBeTruthy();
      const labels = screen.getAllByText("9:00");
      // ブロックを含む行(flex)= 目盛りの列を直接の子に持つ行
      const blockRow = labels
        .map((l) => l.parentElement!.parentElement!)
        .find((row) => row.contains(block));
      expect(blockRow).toBeTruthy();
      expect(blockRow!.querySelector('[data-testid="add-actual"]')).toBeNull();
      expect(blockRow!.textContent).not.toContain("手入力の実績は予定確定後に追加できます");
      // 目盛りの top とブロックの top が同じ式(minuteToY+8)
      const label = labels.find((l) => blockRow!.contains(l))!;
      expect(block.style.top).toBe(label.style.top);
    });
  }
});
