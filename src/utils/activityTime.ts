// W9: 活動を記録の任意の時刻欄まわりの純粋関数
const toMin = (t: string): number => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};
const fromMin = (n: number): string =>
  `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

/** "HH:mm" に分を足す。24:00 を上限とする */
export function addMinutesToTime(t: string, minutes: number): string {
  return fromMin(Math.min(24 * 60, toMin(t) + minutes));
}

/** 開始だけ入っていれば終了は開始+30分 */
export function resolveActivityTimes(
  startTime?: string,
  endTime?: string,
): { startTime?: string; endTime?: string } {
  if (!startTime) return {};
  return { startTime, endTime: endTime || addMinutesToTime(startTime, 30) };
}

export const ACTIVITY_TIME_RANGE_ERROR = "終了は開始より後にしてください";

/** 終了≦開始ならエラー文言。終了未入力（=開始+30分）や両方空は問題なし */
export function validateActivityTimes(
  startTime?: string,
  endTime?: string,
): string | null {
  if (!startTime) return null;
  const { endTime: e } = resolveActivityTimes(startTime, endTime);
  if (e && toMin(e) <= toMin(startTime)) return ACTIVITY_TIME_RANGE_ERROR;
  return null;
}

/**
 * 時刻なしの活動の置き場所: 実績列の既存ブロックの最も遅い終了の直後に 30 分。
 * ブロックなし→09:00–09:30。24:00 を越えるなら 23:30–24:00 に寄せる。
 */
/** 実績ブロックが画面上で占める最低の長さ（分）。BlockBar の最低の高さ 24px（HOUR_PX=64）を上回る値 */
export const MIN_VISUAL_MIN = 30;

export function nextFreeSlot(
  blocks: { startTime?: string; endTime: string; isActual?: boolean }[],
): { startTime: string; endTime: string } {
  const actual = blocks.filter((b) => b.isActual);
  if (actual.length === 0) return { startTime: "09:00", endTime: "09:30" };
  // C-4（朱雀 r12c2b S2）: 長さ0（ステージ変更など）や短いブロックも画面では最低の高さで描かれるため、
  // 開始から MIN_VISUAL_MIN 分は埋まっているとみなし、新しいブロックと重ねない
  const last = Math.max(
    ...actual.map((b) => {
      const end = toMin(b.endTime);
      return b.startTime ? Math.max(end, toMin(b.startTime) + MIN_VISUAL_MIN) : end;
    }),
  );
  if (last + 30 > 24 * 60) return { startTime: "23:30", endTime: "24:00" };
  return { startTime: fromMin(last), endTime: fromMin(last + 30) };
}
