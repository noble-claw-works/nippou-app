import { useState, useEffect } from "react";
import type { TrackingSession } from "../../types/index";

export function useTrackingTimer(
  trackingSession: TrackingSession | null,
): number {
  // 経過秒は「どのセッションの値か」を key で保持し、セッション終了/切替時は 0 を派生させる
  const [tick, setTick] = useState<{ key: TrackingSession | null; secs: number }>({
    key: null,
    secs: 0,
  });

  useEffect(() => {
    if (!trackingSession) return;
    const timer = setInterval(
      () =>
        setTick({
          key: trackingSession,
          secs: Math.floor(
            (Date.now() - new Date(trackingSession.startedAt).getTime()) / 1000,
          ),
        }),
      1000,
    );
    return () => clearInterval(timer);
  }, [trackingSession]);

  return trackingSession && tick.key === trackingSession ? tick.secs : 0;
}
