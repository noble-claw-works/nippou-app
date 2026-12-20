import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ReadOnlyTimelineColumn } from "../components/report/ReadOnlyTimeline/ReadOnlyTimelineColumn";
import type { TimeBlock } from "../types";

const mk = (id: string, startTime: string, endTime: string, title: string): TimeBlock => ({
  id, reportId: "r1", type: "other", startTime, endTime, title, memo: "",
  isPlanned: false, isActual: true, attachments: [],
});

// 朱雀 r15a: 高さ 28px の詰めた表示で、アイコンの text-xs（行高 16px）のせいで 2 行目が下端を越えていた
describe("詰めた表示の行の高さ", () => {
  it("1行目の全要素と2行目が leading-none の 10px で、mt-0.5 を使わない", () => {
    render(
      <ReadOnlyTimelineColumn
        blocks={[mk("a", "15:10", "15:10", "ステージ変更"), mk("b", "15:10", "15:40", "商談報告"), mk("c", "15:40", "16:40", "次の予定")]}
        customers={[]}
        kind="actual"
        onSelectBlock={() => {}}
      />,
    );
    for (const n of screen.getAllByTestId("block-bar-narrow")) {
      const row = n.firstElementChild as HTMLElement;
      for (const span of Array.from(row.children) as HTMLElement[]) {
        expect(span.className).toContain("text-[10px]");
        expect(span.className).toContain("leading-none");
        expect(span.className).not.toContain("text-xs");
      }
      const title = n.querySelector("p") as HTMLElement;
      expect(title.className).toContain("leading-none");
      expect(title.className).not.toContain("mt-0.5");
    }
  });
});
