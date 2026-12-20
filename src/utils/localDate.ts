import { format } from "date-fns";

/**
 * 端末のローカル日付を yyyy-MM-dd で返す。
 * new Date().toISOString().slice(0, 10) は UTC 日付なので、日本時間 0:00〜8:59 は前日になる。
 * 「今日」の日付はこれを使う。
 */
export function localDateStr(d: Date = new Date()): string {
  return format(d, "yyyy-MM-dd");
}
