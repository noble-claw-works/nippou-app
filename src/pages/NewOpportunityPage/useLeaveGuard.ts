// useLeaveGuard.ts — BrowserRouter（非データルーター）では useBlocker が使えないため、
// ページ外の a[href]（左メニューの NavLink 等）のクリックを capture 段階で横取りして確認を出す。
// 再読込・タブを閉じる時は beforeunload でブラウザ標準の確認を出す。

import { useEffect, useRef } from 'react';

/** クリックされた要素から、アプリ内遷移として横取りすべきリンクの遷移先（path+search+hash）を返す。対象外は null */
export function resolveInternalLinkTarget(ev: MouseEvent, origin: string, currentPath: string): string | null {
  if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return null;
  const el = (ev.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!el) return null;
  const t = el.getAttribute('target');
  if (t && t !== '_self') return null;
  if (el.hasAttribute('download')) return null;
  let url: URL;
  try {
    url = new URL(el.href, origin);
  } catch {
    return null;
  }
  if (url.origin !== origin) return null;
  const to = url.pathname + url.search + url.hash;
  if (to === currentPath) return null;
  return to;
}

const GUARD_KEY = '__newOppLeaveGuard';

/**
 * to=null は「ブラウザの戻る」。未保存になった時点で履歴に1段積み、popstate で確認を出す。
 * 戻り値 goBack は「一つ前の画面へ」（積んだ段を飛ばす）。
 */
export function useLeaveGuard(shouldConfirm: () => boolean, onBlocked: (to: string | null) => void) {
  const shouldRef = useRef(shouldConfirm);
  const blockedRef = useRef(onBlocked);
  useEffect(() => {
    shouldRef.current = shouldConfirm;
    blockedRef.current = onBlocked;
  });
  const pushedRef = useRef(false);
  // リンクで破棄して離れる時: 積んだ段を戻してから遷移する（履歴に新規画面が二重に残らないように）
  const pendingRef = useRef<(() => void) | null>(null);

  const leaveTo = (go: () => void) => {
    if (!pushedRef.current) { go(); return; }
    pushedRef.current = false;
    pendingRef.current = go;
    window.history.back();
  };

  const goBack = () => {
    const steps = pushedRef.current ? -2 : -1;
    pushedRef.current = false;
    window.history.go(steps);
  };

  useEffect(() => {
    const onClick = (ev: MouseEvent) => {
      if (!shouldRef.current()) return;
      const cur = window.location.pathname + window.location.search + window.location.hash;
      const to = resolveInternalLinkTarget(ev, window.location.origin, cur);
      if (!to) return;
      ev.preventDefault();
      ev.stopPropagation();
      blockedRef.current(to);
    };
    const onBeforeUnload = (ev: BeforeUnloadEvent) => {
      if (!shouldRef.current()) return;
      ev.preventDefault();
      ev.returnValue = '';
    };
    const push = () => {
      window.history.pushState({ ...(window.history.state ?? {}), [GUARD_KEY]: true }, '');
      pushedRef.current = true;
    };
    // 未保存になったら1段積む（提案商品フォームの入力中は ref なので定期確認）
    const sync = () => {
      if (!pushedRef.current && shouldRef.current()) push();
    };
    const onPopState = () => {
      if (pendingRef.current) {
        const go = pendingRef.current;
        pendingRef.current = null;
        go();
        return;
      }
      if (!pushedRef.current) return;
      if (shouldRef.current()) {
        push(); // ページに留まる（積み直す）
        blockedRef.current(null);
      } else {
        pushedRef.current = false;
        window.history.go(-1); // 入力が無ければそのまま一つ前へ
      }
    };
    const timer = window.setInterval(sync, 200);
    document.addEventListener('input', sync, true);
    document.addEventListener('change', sync, true);
    window.addEventListener('popstate', onPopState);
    document.addEventListener('click', onClick, true);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('input', sync, true);
      document.removeEventListener('change', sync, true);
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, []);

  return { goBack, leaveTo };
}
