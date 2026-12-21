// =====================================================
// myWorkDates.ts — マイワーク用の日付ユーティリティ（YYYY-MM-DD 文字列ベース）
// =====================================================

function parse(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fmt(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

export function addDaysStr(s: string, n: number): string {
  const dt = parse(s);
  dt.setUTCDate(dt.getUTCDate() + n);
  return fmt(dt);
}

/** a - b（日数） */
export function diffDays(a: string, b: string): number {
  return Math.round((parse(a).getTime() - parse(b).getTime()) / 86400000);
}

/** その週の日曜日（週は月曜始まり・日曜終わり） */
export function weekEnd(s: string): string {
  const dow = parse(s).getUTCDay(); // 0=日
  return addDaysStr(s, dow === 0 ? 0 : 7 - dow);
}

const WD = ["日", "月", "火", "水", "木", "金", "土"];

/** 12/21（月） */
export function mdWithWeekday(s: string): string {
  const dt = parse(s);
  return `${dt.getUTCMonth() + 1}/${dt.getUTCDate()}（${WD[dt.getUTCDay()]}）`;
}
