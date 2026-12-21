import { useState } from "react";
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

  it("Esc は背面の stopPropagation に関わらず閉じる／フォーカスは中に入る／Tab は外へ抜けない／閉じたらクリック元に戻る", () => {
    const onClose = vi.fn();
    function Host() {
      const [b, setB] = useState<TimeBlock | null>(null);
      return (
        <div>
          <button data-testid="opener" onClick={() => setB(block)}>開く</button>
          <button data-testid="behind">背面</button>
          <BlockDetailModal block={b} onClose={() => { onClose(); setB(null); }} />
        </div>
      );
    }
    render(<Host />);
    const opener = screen.getByTestId("opener");
    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole("dialog");
    expect(dialog.contains(document.activeElement)).toBe(true);
    // Tab を繰り返しても背面へ抜けない
    for (let i = 0; i < 6; i++) {
      fireEvent.keyDown(document.activeElement as Element, { key: "Tab" });
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    fireEvent.keyDown(document.activeElement as Element, { key: "Tab", shiftKey: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
    // 背面で keydown が伝播停止されても Esc で閉じる
    const behind = screen.getByTestId("behind");
    behind.addEventListener("keydown", (e) => e.stopPropagation());
    fireEvent.click(dialog);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("IME 変換中の Esc では閉じない", () => {
    const onClose = vi.fn();
    render(<BlockDetailModal block={block} onClose={onClose} />);
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape", isComposing: true });
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape", keyCode: 229 });
    expect(onClose).not.toHaveBeenCalled();
  });
});
