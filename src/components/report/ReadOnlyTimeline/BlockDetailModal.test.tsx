import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BlockDetailModal } from "./BlockDetailModal";
import type { TimeBlock } from "../../../types";

const block = { id: "b1", type: "work", title: "T", startTime: "09:00", endTime: "10:00" } as unknown as TimeBlock;

describe("BlockDetailModal", () => {
  it("Esc で onClose が呼ばれる（閉じるボタンと同じ）", () => {
    const onClose = vi.fn();
    render(<BlockDetailModal block={block} onClose={onClose} />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "閉じる" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("閉じている間は Esc に反応しない", () => {
    const onClose = vi.fn();
    render(<BlockDetailModal block={null} onClose={onClose} />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });
});
