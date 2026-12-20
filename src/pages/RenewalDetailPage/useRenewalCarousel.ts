import { useCallback, useEffect, useMemo, useRef } from "react";
import type { NavigateFunction } from "react-router-dom";
import type { RenewalCase, Role } from "../../types";

interface CarouselParams {
  id: string | undefined;
  navigate: NavigateFunction;
  currentRole: Role;
  currentUserId: string;
  getRenewalCases: (opts?: { role?: string; userId?: string }) => RenewalCase[];
}

export function useRenewalCarousel({
  id,
  navigate,
  currentRole,
  currentUserId,
  getRenewalCases,
}: CarouselParams) {
  // ── T5-04: 横カルーセル（一覧と同じ並び・ロール別フィルタ） ──
  // 並び順は一覧準拠（getRenewalCases: ロール別フィルタ + maturityDate 昇順）
  const orderedIds = useMemo(
    () =>
      getRenewalCases({ role: currentRole, userId: currentUserId }).map(
        (c) => c.id,
      ),
    [getRenewalCases, currentRole, currentUserId],
  );
  const currentIndex = id ? orderedIds.indexOf(id) : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < orderedIds.length - 1;

  // 移動前自動保存: 各入力は onChange で即時 saveRenewalSurvey 済みのため
  // 画面遷移時点でワーキング値は確定済み。ここでは遷移のみ行う。
  // タブ保持: React Router の param 変更では同一コンポーネントが再利用され
  // useState(tab) が維持されるため、明示的な引き継ぎは不要。
  const goTo = useCallback(
    (targetIndex: number) => {
      if (targetIndex < 0 || targetIndex >= orderedIds.length) return;
      const targetId = orderedIds[targetIndex];
      if (!targetId || targetId === id) return;
      navigate(`/renewals/${targetId}`);
    },
    [orderedIds, id, navigate],
  );
  const goPrev = useCallback(() => {
    if (hasPrev) goTo(currentIndex - 1);
  }, [hasPrev, goTo, currentIndex]);
  const goNext = useCallback(() => {
    if (hasNext) goTo(currentIndex + 1);
  }, [hasNext, goTo, currentIndex]);

  // ← → キー操作（入力要素にフォーカス中は無効）
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement | null;
      const tag = t?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        t?.isContentEditable
      ) {
        return;
      }
      if (ev.key === "ArrowLeft") {
        ev.preventDefault();
        goPrev();
      } else if (ev.key === "ArrowRight") {
        ev.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goPrev, goNext]);

  // スワイプ（タッチ）
  const touchStartX = useRef<number | null>(null);
  const onTouchStart = useCallback((ev: React.TouchEvent) => {
    touchStartX.current = ev.touches[0]?.clientX ?? null;
  }, []);
  const onTouchEnd = useCallback(
    (ev: React.TouchEvent) => {
      if (touchStartX.current == null) return;
      const endX = ev.changedTouches[0]?.clientX ?? touchStartX.current;
      const dx = endX - touchStartX.current;
      touchStartX.current = null;
      const THRESHOLD = 60;
      if (dx <= -THRESHOLD) goNext();
      else if (dx >= THRESHOLD) goPrev();
    },
    [goNext, goPrev],
  );

  return {
    orderedIds,
    currentIndex,
    hasPrev,
    hasNext,
    goPrev,
    goNext,
    onTouchStart,
    onTouchEnd,
  };
}
