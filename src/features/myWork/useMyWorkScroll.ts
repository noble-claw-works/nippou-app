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
  useEffect(() => {
    if (!active) return;
    const onScroll = (e: Event) => {
      const t = e.target;
      const self = ref.current;
      if (restoring.current || !(t instanceof HTMLElement) || !self || !t.contains(self)) return;
      saveScrollTop(t.scrollTop);
    };
    document.addEventListener("scroll", onScroll, true);
    return () => document.removeEventListener("scroll", onScroll, true);
  }, [active, ref]);
}
