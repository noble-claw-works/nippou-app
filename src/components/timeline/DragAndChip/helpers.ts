import type { BlockType } from "../../../types";
import { DAY_END, DAY_START, HOUR_PX, SNAP, STORAGE_KEY } from "./constants";

export function minuteToY(min: number): number {
  return ((min - DAY_START) / 60) * HOUR_PX;
}

/**
 * 描画用の範囲。表示枠(DAY_START〜DAY_END)の外の時刻(例: 深夜 02:53 のステージ変更)は
 * 枠の外(上の案内カードの下など)に描かれて隠れるため、枠の端に寄せて描く。
 * 表示する時刻の文字は元の値のまま(朱雀 r12k2 S2)。
 */
export function visualRange(startMin: number, endMin: number): { start: number; end: number } {
  const lastStart = DAY_END - 30;
  const start = Math.min(Math.max(startMin, DAY_START), lastStart);
  const end = Math.min(Math.max(endMin, start), DAY_END);
  return { start, end };
}

export function yToMinute(y: number, containerTop: number): number {
  const relY = y - containerTop;
  const raw = DAY_START + (relY / HOUR_PX) * 60;
  return Math.round(raw / SNAP) * SNAP;
}

export function getLastChip(): BlockType | null {
  try {
    return localStorage.getItem(STORAGE_KEY) as BlockType | null;
  } catch {
    return null;
  }
}

export function saveLastChip(t: BlockType) {
  try {
    localStorage.setItem(STORAGE_KEY, t);
  } catch {
    /* noop */
  }
}

/** 仮ブロックの時間範囲を "HH:MM - HH:MM ⏱Xh Ym" でフォーマット */
export function formatRange(startMin: number, endMin: number): string {
  const dur = endMin - startMin;
  const h = Math.floor(dur / 60);
  const m = dur % 60;
  const fmt = (n: number) =>
    `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  const durStr = h > 0 && m > 0 ? `${h}h${m}m` : h > 0 ? `${h}h` : `${m}m`;
  return `${fmt(startMin)} - ${fmt(endMin)} ⏱${durStr}`;
}
