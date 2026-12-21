import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * ダイアログ共通のキーボード/フォーカス制御。
 * - Esc で閉じる（window の capture で拾うので、背面要素の stopPropagation に左右されない。IME 変換中は無視）
 * - 開いたらダイアログ内へフォーカス移動、Tab/Shift+Tab は内側で循環（背面へ抜けない）
 * - 閉じたら開く前にフォーカスのあった要素（クリック元）へ戻す
 */
export function useDialogA11y(
  open: boolean,
  onClose: () => void,
  containerRef: RefObject<HTMLElement | null>,
) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const container = containerRef.current;
    const items = () =>
      container ? Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];
    const first = items()[0];
    (first ?? container)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (e.isComposing || e.keyCode === 229) return;
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !container) return;
      const list = items();
      if (list.length === 0) {
        e.preventDefault();
        container.focus();
        return;
      }
      const head = list[0];
      const tail = list[list.length - 1];
      const active = document.activeElement;
      if (!container.contains(active)) {
        e.preventDefault();
        head.focus();
      } else if (e.shiftKey && (active === head || active === container)) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && active === tail) {
        e.preventDefault();
        head.focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      if (opener && opener.isConnected) opener.focus();
    };
  }, [open, containerRef]);
}
