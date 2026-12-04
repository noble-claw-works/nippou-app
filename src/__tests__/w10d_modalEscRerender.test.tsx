// W10d: キー押下の最中に再描画が走っても Modal の Esc ハンドラが外れない（W10c 回帰・強化）
// 再現条件: Modal の document keydown listener より前に登録された listener（他コンポーネント等）が
// 同じ keydown で再描画を起こすと、onClose が deps にある実装では listener が付け替わり、
// 同一イベントでは付け替え後の listener が呼ばれず Esc が効かない。
import { describe, it, expect } from "vitest";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { render } from "@testing-library/react";
import { Modal } from "../components/ui/Modal";

const hook: { bump: (() => void) | null } = { bump: null };

function Host({ onEsc }: { onEsc: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    hook.bump = () => flushSync(() => setN((x) => x + 1));
  }, []);
  return (
    <Modal open onClose={() => { onEsc(); }} title="t">
      <span>{n}</span>
    </Modal>
  );
}

describe("W10d Modal Esc は keydown 中の再描画に耐える", () => {
  it("先に登録された document listener が再描画しても、同じ Esc で onClose が1回呼ばれる", () => {
    let closed = 0;
    const pre = () => hook.bump?.();
    document.addEventListener("keydown", pre);
    try {
      render(<Host onEsc={() => { closed++; }} />);
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    } finally {
      document.removeEventListener("keydown", pre);
    }
    expect(closed).toBe(1);
  });
});
