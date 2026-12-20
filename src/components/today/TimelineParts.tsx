import { minutesToTime } from "../../utils";
import {
  DAY_START,
  DAY_END,
  HOUR_PX,
  minuteToY,
} from "../timeline/DragAndChip";
import type { DragState } from "../timeline/DragAndChip";

// ─── TimeGrid (shared hour lines) ─────────────────────────────────────────────
export function TimeGrid() {
  return (
    <>
      {Array.from({ length: (DAY_END - DAY_START) / 60 + 1 }).map((_, i) => (
        <div
          key={i}
          style={{ top: `${minuteToY(DAY_START + i * 60) + 8}px` }}
          className="absolute left-0 right-0 border-t border-gray-100 pointer-events-none"
        />
      ))}
    </>
  );
}

// ─── DragGhost ────────────────────────────────────────────────────────────────
export function DragGhost({
  dragState,
  col,
}: {
  dragState: DragState;
  col: "planned" | "actual";
}) {
  const colorClass =
    col === "planned"
      ? "border-blue-400 bg-blue-50/60 text-blue-600"
      : "border-emerald-400 bg-emerald-50/60 text-emerald-600";
  const dur = dragState.endMin - dragState.startMin;
  const h = Math.floor(dur / 60);
  const m = dur % 60;
  const durStr = h > 0 && m > 0 ? `${h}h${m}m` : h > 0 ? `${h}h` : `${m}m`;

  return (
    <div
      style={{
        top: `${minuteToY(dragState.startMin) + 8}px`,
        height: `${Math.max(((dragState.endMin - dragState.startMin) / 60) * HOUR_PX - 4, 20)}px`,
        left: "4px",
        right: "4px",
      }}
      className={`absolute rounded-lg border-2 border-dashed pointer-events-none z-10 flex items-start px-2 py-1 ${colorClass}`}
    >
      <span className="text-xs font-medium mt-0.5 truncate">
        {`${minutesToTime(dragState.startMin)} - ${minutesToTime(dragState.endMin)} ⏱${durStr}`}
      </span>
    </div>
  );
}

// ─── Hour label rails ─────────────────────────────────────────────────────────
export function MobileHourRail({ totalHeight }: { totalHeight: number }) {
  return (
    <div
      className="relative flex-shrink-0 bg-gray-50"
      style={{ width: "36px" }}
    >
      {Array.from({ length: (DAY_END - DAY_START) / 60 + 1 }).map((_, i) => {
        const min = DAY_START + i * 60;
        const h = Math.floor(min / 60);
        return (
          <div
            key={i}
            style={{ top: `${minuteToY(min) + 8}px` }}
            className="absolute right-1 text-[9px] text-gray-400 leading-none pointer-events-none"
          >
            {h}:00
          </div>
        );
      })}
      <div style={{ height: `${totalHeight}px` }} />
    </div>
  );
}

export function DesktopHourRail() {
  return (
    <div
      className="relative flex-shrink-0 bg-gray-50/50"
      style={{ width: "40px" }}
    >
      {Array.from({ length: (DAY_END - DAY_START) / 60 + 1 }).map((_, i) => {
        const min = DAY_START + i * 60;
        const h = Math.floor(min / 60);
        const m = min % 60;
        return (
          <div
            key={i}
            style={{ top: `${minuteToY(min) + 8}px` }}
            className="absolute right-1 text-[10px] text-gray-400 leading-none pointer-events-none"
          >
            {h}:{String(m).padStart(2, "0")}
          </div>
        );
      })}
    </div>
  );
}
