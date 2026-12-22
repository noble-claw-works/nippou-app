import { useEffect, type RefObject } from 'react';

/** open 中に Esc でポップオーバーを閉じ、開いたボタンへフォーカスを戻す */
export function useEscapeClose(open: boolean, onClose: () => void, triggerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
      triggerRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose, triggerRef]);
}
