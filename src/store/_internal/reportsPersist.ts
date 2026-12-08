// =====================================================
// reportsPersist.ts — 日報（活動ブロック）の localStorage 永続化（ゲートA 指摘A）
//  活動履歴の実体は日報 TimeBlock（opportunityId 紐付け）。従来は seed 固定で
//  リロードすると案件詳細の活動履歴が 0 件に戻っていた。
//  seed と同一参照の日報は保存せず、追加・変更された日報だけを保存し、
//  読込時は seed に id で上書きマージする。
// =====================================================
import type { DailyReport } from "../../types";

export const REPORTS_STORAGE_KEY = "nippou.reports.v1";

function storage(): Storage | null {
  return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
}

/** seed に保存済みの日報を id でマージして返す（保存が無い/壊れていれば seed のまま） */
export function loadPersistedReports(seed: DailyReport[]): DailyReport[] {
  const ls = storage();
  if (!ls) return seed;
  try {
    const raw = ls.getItem(REPORTS_STORAGE_KEY);
    if (!raw) return seed;
    const stored = JSON.parse(raw) as DailyReport[];
    if (!Array.isArray(stored)) return seed;
    const byId = new Map(stored.filter((r) => r && r.id).map((r) => [r.id, r]));
    const merged = seed.map((r) => byId.get(r.id) ?? r);
    const seedIds = new Set(seed.map((r) => r.id));
    for (const r of stored) if (r && r.id && !seedIds.has(r.id)) merged.push(r);
    return merged;
  } catch {
    return seed;
  }
}

/** seed から変化した日報（新規・変更）だけを保存する */
export function persistReports(reports: DailyReport[], seed: DailyReport[]): void {
  const ls = storage();
  if (!ls) return;
  const seedById = new Map(seed.map((r) => [r.id, r]));
  const changed = reports.filter((r) => seedById.get(r.id) !== r);
  try {
    if (changed.length === 0) ls.removeItem(REPORTS_STORAGE_KEY);
    else ls.setItem(REPORTS_STORAGE_KEY, JSON.stringify(changed));
  } catch {
    /* 容量超過などは無視（モック） */
  }
}
