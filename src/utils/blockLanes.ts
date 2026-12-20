// C-4 (朱雀 r12 S2): 見かけの占有範囲が重なるブロックを横に並べるレーン割り当て（表示専用・データは変えない）
import { MIN_VISUAL_MIN } from "./activityTime";

const toMin = (t: string): number => {
  const [h, m] = (t || "0:0").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

export interface LaneInfo {
  lane: number;
  laneCount: number;
}

/** 見かけの占有範囲 [start, max(end, start+MIN_VISUAL_MIN)] */
export function visualOccupancy(startTime: string, endTime: string): { start: number; end: number } {
  const start = toMin(startTime);
  return { start, end: Math.max(toMin(endTime), start + MIN_VISUAL_MIN) };
}

/**
 * 範囲が重なるブロック同士を連結グループにし、グループ内でレーンを割り当てる。
 * 重ならないブロックは lane 0 / laneCount 1（全幅）。
 */
export function assignBlockLanes<T extends { id: string; startTime: string; endTime: string }>(
  blocks: T[],
): Map<string, LaneInfo> {
  const items = blocks
    .map((b, i) => ({ id: b.id, i, ...visualOccupancy(b.startTime, b.endTime) }))
    .sort((a, b) => a.start - b.start || a.end - b.end || a.i - b.i);
  const result = new Map<string, LaneInfo>();
  let group: { id: string; lane: number }[] = [];
  let laneEnds: number[] = [];
  let groupEnd = -Infinity;
  const flush = () => {
    for (const g of group) result.set(g.id, { lane: g.lane, laneCount: laneEnds.length });
    group = [];
    laneEnds = [];
  };
  for (const it of items) {
    if (group.length > 0 && it.start >= groupEnd) {
      flush();
      groupEnd = -Infinity;
    }
    let lane = laneEnds.findIndex((e) => e <= it.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(it.end);
    } else {
      laneEnds[lane] = it.end;
    }
    group.push({ id: it.id, lane });
    groupEnd = Math.max(groupEnd, it.end);
  }
  flush();
  return result;
}

/** レーン情報から left/width(/right) のスタイルを作る。1レーンは従来どおり左右 4px */
export function laneStyle(info?: LaneInfo): { left: string; right?: string; width?: string } {
  if (!info || info.laneCount <= 1) return { left: "4px", right: "4px" };
  const w = 100 / info.laneCount;
  return {
    left: `calc(${w * info.lane}% + ${info.lane === 0 ? 4 : 2}px)`,
    width: `calc(${w}% - ${info.lane === 0 || info.lane === info.laneCount - 1 ? 6 : 4}px)`,
  };
}
