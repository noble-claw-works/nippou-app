import type { FocusEvent } from "react";

/** メニューのラッパー用 onBlur。フォーカスがラッパーの外（relatedTarget がある場合のみ）へ出たら閉じる */
export function focusOutClose(close: () => void) {
  return (e: FocusEvent<HTMLElement>) => {
    const next = e.relatedTarget as Node | null;
    if (next && !e.currentTarget.contains(next)) close();
  };
}
