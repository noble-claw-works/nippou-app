import { minuteToY, visualRange } from "../../timeline/DragAndChip";
import type { TimeBlock } from "../../../types";

export function timeToMin(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

const NEXT_BLOCK_GAP_PX = 4;

function visualStartY(b: TimeBlock): number {
  const { start } = visualRange(timeToMin(b.startTime), timeToMin(b.endTime));
  return minuteToY(start);
}

/**
 * 同じ列の blocks のうち、block より開始が後 (strictly >) のものの最も早い開始までの px から
 * 4px の間隔を引いた値。後続がなければ undefined。BlockBar と同じ minuteToY/visualRange 基準。
 */
export function maxHeightBeforeNext(
  block: TimeBlock,
  blocks: TimeBlock[],
): number | undefined {
  const own = visualStartY(block);
  let next: number | undefined;
  for (const b of blocks) {
    const y = visualStartY(b);
    if (y > own && (next === undefined || y < next)) next = y;
  }
  return next === undefined ? undefined : next - own - NEXT_BLOCK_GAP_PX;
}
