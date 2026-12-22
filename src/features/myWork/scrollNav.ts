// マイワーク: 欄への移動（内部スクロール領域をスクロールし、見出しへフォーカス）＋スクロール位置の保存・復元（閲覧状態のみ）
const KEY = "mywork-scroll-top";

function scrollParent(el: HTMLElement): HTMLElement | null {
  let p = el.parentElement;
  while (p) {
    const oy = getComputedStyle(p).overflowY;
    if (oy === "auto" || oy === "scroll") return p;
    p = p.parentElement;
  }
  return null;
}

/** ids の先頭から順に探し、最初に見つかった要素へスクロール＋フォーカス */
export function goToHeading(ids: string[]): void {
  const el = ids.map((i) => document.getElementById(i)).find((e): e is HTMLElement => !!e);
  if (!el) return;
  const sp = scrollParent(el);
  const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
  if (sp) {
    const top = sp.scrollTop + el.getBoundingClientRect().top - sp.getBoundingClientRect().top - 12;
    sp.scrollTo?.({ top: Math.max(0, top), behavior });
  } else {
    el.scrollIntoView?.({ behavior, block: "start" });
  }
  el.focus({ preventScroll: true });
}

export function saveScrollTop(top: number): void {
  try {
    sessionStorage.setItem(KEY, String(Math.round(top)));
  } catch {
    /* 保存不可でも動作に影響なし */
  }
}

export function loadScrollTop(): number {
  try {
    const v = Number(sessionStorage.getItem(KEY));
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}
