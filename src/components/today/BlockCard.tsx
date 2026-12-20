import { BLOCK_COLORS, BLOCK_EMOJIS, BLOCK_LABELS, minutesToTime } from '../../utils';
import { laneStyle, type LaneInfo } from '../../utils/blockLanes';
import type { TimeBlock } from '../../types';
import { HOUR_PX, minuteToY, visualRange } from '../timeline/DragAndChip';

// ─── BlockCard Props ─────────────────────────────────────────────────────────
export interface BlockCardProps {
  block: TimeBlock;
  isDragging: boolean;
  startMin: number;
  endMin: number;
  origStart: number;
  origEnd: number;
  col: 'planned' | 'actual';
  showActualizeBtn: boolean;
  /** undefined = D&D無効（F1: 提出済み実績ブロックのD&Dを封じる時に undefined を渡す） */
  onDragStart?: (e: React.MouseEvent, mode: 'move' | 'resizeTop' | 'resizeBottom') => void;
  onClick: (e: React.MouseEvent) => void;
  onActualize: (e: React.MouseEvent) => void;
  /** 見かけの範囲が重なる時の横並び情報 */
  lane?: LaneInfo;
}

// ─── BlockCard Component ──────────────────────────────────────────────────────
export function BlockCard({
  block, isDragging, startMin, endMin,
  col, showActualizeBtn,
  onDragStart, onClick, onActualize, lane,
}: BlockCardProps) {
  // 表示枠外の時刻は枠の端に寄せて描く(朱雀 r12k2 S2)。ドラッグ計算は元の値のまま。
  const vr = visualRange(startMin, endMin);
  const top = minuteToY(vr.start) + 8;
  const height = Math.max(((vr.end - vr.start) / 60) * HOUR_PX - 4, 24);
  const colorClass = BLOCK_COLORS[block.type];
  const borderStyle = col === 'planned' ? 'border-dashed' : 'border-solid';

  return (
    <div
      key={block.id}
      data-block="true"
      style={{
        top: `${top}px`, height: `${height}px`,
        ...laneStyle(lane),
        cursor: isDragging ? 'grabbing' : onDragStart ? 'grab' : 'default',
        opacity: isDragging ? 0.85 : 1,
        zIndex: isDragging ? 20 : 10,
        transition: isDragging ? 'none' : 'box-shadow 0.15s',
      }}
      className={`absolute rounded-lg px-2 py-1 select-none group hover:shadow-md border ${borderStyle} ${colorClass}`}
      onMouseDown={onDragStart ? e => onDragStart(e, 'move') : undefined}
      onClick={onClick}
    >
      {/* resize top handle */}
      <div
        className={`absolute top-0 left-0 right-0 h-2 z-10 ${onDragStart ? 'cursor-ns-resize' : ''}`}
        onMouseDown={onDragStart ? e => { e.stopPropagation(); onDragStart(e, 'resizeTop'); } : undefined}
      />
      <div className="flex items-center gap-1 text-xs font-medium truncate pointer-events-none">
        <span>{BLOCK_EMOJIS[block.type]}</span>
        <span className="truncate">{block.title || BLOCK_LABELS[block.type]}</span>
{block.timeUnspecified && block.isActual && (
          <span data-testid="time-unspecified" className="text-[10px] px-1 rounded bg-gray-100 text-gray-600 border border-gray-300 flex-shrink-0">時刻未指定</span>
        )}
        {block.appendedAfterApproval && (
          <span data-testid="appended-after-approval" className="text-[10px] px-1 rounded bg-amber-100 text-amber-800 border border-amber-300 flex-shrink-0">承認後に追記</span>
        )}
      </div>
      <div className="text-[10px] text-current opacity-70 pointer-events-none">
        {minutesToTime(startMin)}–{minutesToTime(endMin)}
      </div>
      {/* visit result badges */}
      {block.type === 'visit' && (block.collected || block.nextAppointment) && height >= 44 && (
        <div className="flex flex-wrap gap-0.5 mt-0.5 pointer-events-none">
          {block.collected && (
            <span className="text-[9px] bg-green-100 text-green-700 px-1 rounded">✓集金済</span>
          )}
          {block.nextAppointment && (
            <span className="text-[9px] bg-blue-100 text-blue-700 px-1 rounded">
              AP:{block.nextAppointment.slice(5)}
            </span>
          )}
        </div>
      )}
      {/* memo display - P1-3: 常時表示 */}
      {block.memo && (
        <div className="text-xs text-gray-600 line-clamp-2 mt-0.5 pointer-events-none leading-tight bg-yellow-50 bg-opacity-60 px-1 py-0.5 rounded">
          📝 {block.memo}
        </div>
      )}
      {/* actualize button */}
      {showActualizeBtn && height >= 32 && (
        <button
          className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-bold bg-emerald-500 text-white rounded-md shadow hover:bg-emerald-600 transition-all z-20"
          onMouseDown={e => e.stopPropagation()}
          onClick={e => { e.stopPropagation(); onActualize(e); }}
          title="実績ブロックを生成"
        >
          ✅ 実績化
        </button>
      )}
      {/* resize bottom handle */}
      <div
        className={`absolute bottom-0 left-0 right-0 h-2 z-10 ${onDragStart ? 'cursor-ns-resize' : ''}`}
        onMouseDown={onDragStart ? e => { e.stopPropagation(); onDragStart(e, 'resizeBottom'); } : undefined}
      />
    </div>
  );
}
