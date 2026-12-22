// 幅が breakpoint(px) 未満か。matchMedia が無い環境（テスト等）では false（=広幅）
import { useEffect, useState } from "react";

export function useNarrowViewport(breakpoint = 640): boolean {
  const query = `(max-width: ${breakpoint - 1}px)`;
  const get = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(query).matches;
  const [narrow, setNarrow] = useState(get);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, [query]);
  return narrow;
}
