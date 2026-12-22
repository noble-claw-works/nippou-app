// マイワーク: スクロール位置の保存・復元（実際にスクロールしている祖先＝AppShell のメイン領域も対象）
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { loadScrollTop, restoreScrollTop, saveScrollTop } from "./scrollNav";

/** ref 自身と祖先のうち、実際にスクロールしているものを返す（無ければ ref 自身） */
export function findScroller(self: HTMLElement): HTMLElement {
  let p: HTMLElement | null = self;
  while (p) {
    const oy = getComputedStyle(p).overflowY;
    if ((oy === "auto" || oy === "scroll") && p.scrollHeight > p.clientHeight) return p;
    p = p.parentElement;
  }
  return self;
}

const SAVE_DELAY_MS = 120;

export function useMyWorkScroll(active: boolean, ref: RefObject<HTMLElement | null>): void {
  const restoring = useRef(false); // 復元中の途中位置（高さ不足で丸められた値）を保存しない
  // 復元（描画後に高さが足りない場合は rAF で最大約1秒再試行）
  useLayoutEffect(() => {
    const self = ref.current;
    if (!active || !self) return;
    self.scrollTop = loadScrollTop();
    restoring.current = loadScrollTop() > 0;
    // scroll イベントは次フレームに届くため、終了後 2 フレーム待ってから保存を再開する
    const resume = () => !restoring.current || requestAnimationFrame(() => requestAnimationFrame(() => { restoring.current = false; }));
    const cancel = restoreScrollTop(() => findScroller(self), loadScrollTop(), { onDone: resume });
    return () => {
      cancel();
      restoring.current = false;
    };
  }, [active, ref]);

  // 保存（scroll は bubble しないので capture で拾う。マイワークを内包するスクロール領域のみ）
  // リンクのクリック直前に起きる「フォーカス／自動操作による scrollIntoView」で位置が上書きされないよう、
  // 保存は SAVE_DELAY_MS 遅らせ（trailing throttle）、その間に pointerdown が来たら保留分を捨てる（予定欄リンクが戻らなかった原因）
  useEffect(() => {
    if (!active) return;
    let pending: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const flush = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      if (pending !== null) saveScrollTop(pending);
      pending = null;
    };
    const discard = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      pending = null;
    };
    const onScroll = (e: Event) => {
      const t = e.target;
      const self = ref.current;
      if (restoring.current || !(t instanceof HTMLElement) || !self || !t.contains(self)) return;
      pending = t.scrollTop;
      timer ??= setTimeout(flush, SAVE_DELAY_MS);
    };
    document.addEventListener("scroll", onScroll, true);
    document.addEventListener("pointerdown", discard, true);
    return () => {
      document.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("pointerdown", discard, true);
      flush();
    };
  }, [active, ref]);
}
