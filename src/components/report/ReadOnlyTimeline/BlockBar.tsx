import { BLOCK_COLORS, BLOCK_EMOJIS, BLOCK_LABELS } from "../../../utils";
import { HOUR_PX, minuteToY, visualRange } from "../../timeline/DragAndChip";
import type { TimeBlock } from "../../../types";
import { timeToMin } from "./helpers";
import { laneStyle, type LaneInfo } from "../../../utils/blockLanes";

interface BlockBarProps {
  block: TimeBlock;
  customerName?: string;
  onSelect: (block: TimeBlock) => void;
  lane?: LaneInfo;
  /** 次ブロックに食い込まない上限 px（狭いレーンのみ使用） */
  maxHeight?: number;
}

export function BlockBar({ block, customerName, onSelect, lane, maxHeight }: BlockBarProps) {
  const { start: startMin, end: endMin } = visualRange(
    timeToMin(block.startTime),
    timeToMin(block.endTime),
  );
  const top = minuteToY(startMin) + 8;
  const narrow = (lane?.laneCount ?? 1) > 1;
  const naturalHeight = ((endMin - startMin) / 60) * HOUR_PX - 4;
  const height = narrow
    ? Math.max(naturalHeight, Math.min(44, maxHeight ?? 44))
    : Math.max(naturalHeight, 24);
  const compact = narrow && height < 40;
  const color = BLOCK_COLORS[block.type] ?? "bg-gray-100 border-gray-200";

  const titleText = block.title || BLOCK_LABELS[block.type];
  const unspecified = block.timeUnspecified && block.isActual;
  const ariaLabel = `${unspecified ? "時刻未指定 " : ""}${block.startTime}から${block.endTime} ${BLOCK_LABELS[block.type]} ${block.title || ""} — クリックで詳細`;

  if (narrow) {
    return (
      <button
        type="button"
        role="button"
        aria-label={ariaLabel}
        title={`${unspecified ? "時刻未指定 " : ""}${block.startTime}–${block.endTime} ${titleText}`}
        data-testid="block-bar-narrow"
        style={{ top: `${top}px`, height: `${height}px`, ...laneStyle(lane) }}
        className={`absolute rounded-lg border ${color} px-1.5 ${compact ? "py-0.5" : "py-1"} overflow-hidden shadow-sm text-left cursor-pointer hover:ring-2 hover:ring-blue-400 hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-blue-500`}
        onClick={() => onSelect(block)}
      >
        <div className={compact ? "flex items-center gap-x-1 leading-none whitespace-nowrap" : "flex flex-wrap items-center gap-x-1 leading-tight"}>
          {/* 詰めた表示では text-xs の行高 16px が効くと 28px に収まらないため 10px・leading-none に揃える */}
          <span className={compact ? "text-[10px] leading-none flex-shrink-0" : "text-xs flex-shrink-0"} aria-hidden="true">
            {BLOCK_EMOJIS[block.type]}
          </span>
          <span className={`text-[10px] text-gray-600 tabular-nums ${compact ? "leading-none" : ""} ${compact ? "whitespace-nowrap" : "break-all"}`}>
            {block.startTime}–{block.endTime}
          </span>
          {block.appendedAfterApproval && (
            <span data-testid="appended-after-approval" className="text-[10px] px-1 rounded bg-amber-100 text-amber-800 border border-amber-300 flex-shrink-0">承認後に追記</span>
          )}
        </div>
        <p className={compact ? "text-[10px] font-medium text-gray-800 leading-none line-clamp-1 break-words mt-px" : "text-[11px] font-medium text-gray-800 leading-tight line-clamp-2 break-words"}>
          {titleText}
        </p>
      </button>
    );
  }

  return (
    <button
      type="button"
      role="button"
      aria-label={ariaLabel}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        ...laneStyle(lane),
      }}
      className={`absolute rounded-lg border ${color} px-2 py-1 overflow-hidden shadow-sm text-left cursor-pointer hover:ring-2 hover:ring-blue-400 hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-blue-500`}
      onClick={() => onSelect(block)}
    >
      <div className="flex items-center gap-1 mb-0.5">
        <span className="text-sm flex-shrink-0" aria-hidden="true">
          {BLOCK_EMOJIS[block.type]}
        </span>
        <span className="text-xs font-medium text-gray-800 truncate">
          {block.title || BLOCK_LABELS[block.type]}
        </span>
{block.timeUnspecified && block.isActual && (
          <span data-testid="time-unspecified" className="text-[10px] px-1 rounded bg-gray-100 text-gray-600 border border-gray-300 flex-shrink-0">時刻未指定</span>
        )}
        {block.appendedAfterApproval && (
          <span data-testid="appended-after-approval" className="text-[10px] px-1 rounded bg-amber-100 text-amber-800 border border-amber-300 flex-shrink-0">承認後に追記</span>
        )}
        <span className="ml-auto text-[10px] text-gray-500 tabular-nums flex-shrink-0">
          {block.startTime}–{block.endTime}
        </span>
      </div>
      {customerName && (
        <p className="text-[10px] text-gray-600 truncate">👥 {customerName}</p>
      )}
      {block.memo && height > 50 && (
        <p className="text-[10px] text-gray-500 line-clamp-2 mt-0.5 whitespace-pre-wrap">
          {block.memo}
        </p>
      )}
    </button>
  );
}
