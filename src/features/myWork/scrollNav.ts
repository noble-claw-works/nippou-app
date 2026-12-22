// マイワーク: 欄への移動（内部スクロール領域をスクロールし、見出しへフォーカス）＋スクロール位置の保存・復元（閲覧状態のみ）
const KEY = "mywork-scroll-top";

/** 実際にスクロールしている祖先（overflow auto/scroll で内容が溢れているもの）を優先し、無ければ最初の overflow 祖先 */
export function scrollParent(el: HTMLElement): HTMLElement | null {
  let first: HTMLElement | null = null;
  let p = el.parentElement;
  while (p) {
    const oy = getComputedStyle(p).overflowY;
    if (oy === "auto" || oy === "scroll") {
      if (p.scrollHeight > p.clientHeight) return p;
      first ??= p;
    }
    p = p.parentElement;
  }
  return first;
}

/** 見出しをスクロール領域の上端から margin だけ下に出すための scrollTop */
export function scrollTargetTop(scrollTop: number, elTop: number, containerTop: number, margin = 12): number {
  return Math.max(0, scrollTop + elTop - containerTop - margin);
}

/**
 * 小見出し（今日期限・今週など）へ移動するとき、親の欄の見出し（ctxTop）も一緒に見せる scrollTop。
 * 欄見出しを上端+margin に置いても、小見出しの項目（itemBottom）が画面内（containerHeight）に収まるときだけ欄見出しを優先。
 * 収まらない場合は小見出しを上端に置く（見出し優先）。座標は getBoundingClientRect().top/bottom。
 */
export function scrollTargetWithContext(
  scrollTop: number,
  elTop: number,
  itemBottom: number,
  containerTop: number,
  containerHeight: number,
  ctxTop: number | null,
  margin = 12,
): number {
  const own = scrollTargetTop(scrollTop, elTop, containerTop, margin);
  if (ctxTop === null || ctxTop >= elTop) return own;
  const withCtx = scrollTargetTop(scrollTop, ctxTop, containerTop, margin);
  const itemBottomAfter = itemBottom - (withCtx - scrollTop) - containerTop;
  return itemBottomAfter + margin <= containerHeight ? withCtx : own;
}

/** 小見出しの直後の項目（無ければ見出し自身）の下端 */
function firstItemBottom(el: HTMLElement): number {
  const first = el.nextElementSibling?.querySelector?.("li") ?? el.nextElementSibling ?? el;
  return first.getBoundingClientRect().bottom;
}

/** 保存した scrollTop を復元。内容の描画待ちで高さが足りない場合は rAF で最大 maxMs 再試行。キャンセル関数を返す */
export function restoreScrollTop(
  find: () => HTMLElement | null,
  target: number,
  opts: { maxMs?: number; raf?: (cb: () => void) => number; caf?: (id: number) => void; now?: () => number; onDone?: () => void } = {},
): () => void {
  const { maxMs = 1000, raf = (cb) => requestAnimationFrame(cb), caf = (id) => cancelAnimationFrame(id), now = () => Date.now(), onDone } = opts;
  if (target <= 0) {
    onDone?.();
    return () => {};
  }
  const start = now();
  let id = 0;
  let stopped = false;
  const step = () => {
    if (stopped) return;
    const el = find();
    if (el) {
      el.scrollTop = target;
      if (Math.abs(el.scrollTop - target) <= 2) return onDone?.();
    }
    if (now() - start >= maxMs) return onDone?.();
    id = raf(step);
  };
  step();
  return () => {
    stopped = true;
    caf(id);
  };
}

/** ids の先頭から順に探し、最初に見つかった要素へスクロール＋フォーカス */
export function goToHeading(ids: string[]): void {
  const el = ids.map((i) => document.getElementById(i)).find((e): e is HTMLElement => !!e);
  if (!el) return;
  const sp = scrollParent(el);
  const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
  if (sp) {
    const sectionId = el.closest("section[id]")?.id;
    const ctx = sectionId && el.id !== `${sectionId}-heading` ? document.getElementById(`${sectionId}-heading`) : null;
    const spRect = sp.getBoundingClientRect();
    const top = scrollTargetWithContext(
      sp.scrollTop,
      el.getBoundingClientRect().top,
      firstItemBottom(el),
      spRect.top,
      sp.clientHeight,
      ctx ? ctx.getBoundingClientRect().top : null,
    );
    sp.scrollTo?.({ top, behavior });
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
