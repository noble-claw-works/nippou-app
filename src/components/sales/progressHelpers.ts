// 目標進捗表（メンバー別/チーム別）の共通ヘルパー（コンポーネントではない関数・定数）
export const yen = (n: number) => `¥${Math.round(n).toLocaleString()}`;

export function progressState(rate: number) {
  if (rate >= 100) return { label: '超過', bar: 'bg-green-500', badge: 'bg-green-100 text-green-700' };
  if (rate >= 90) return { label: 'あと少し', bar: 'bg-blue-500', badge: 'bg-blue-100 text-blue-700' };
  return { label: '遅れ', bar: 'bg-orange-400', badge: 'bg-orange-100 text-orange-700' };
}

export const PROGRESS_HEADERS = ['目標', '確定', '合計(見込有)', '目標進捗'];

/** メンバーの個人ページ URL（期間・年度を引き継ぐ） */
export function memberPageUrl(userId: string, periodType: string, period: string, year: string | null) {
  const q = new URLSearchParams({ tab: 'personal', user: userId, pt: periodType, period });
  if (year) q.set('year', year);
  return `/dashboard?${q.toString()}`;
}

/** チームのチームページ URL（期間・年度を引き継ぐ） */
export function teamPageUrl(teamId: string, periodType: string, period: string, year: string | null) {
  const q = new URLSearchParams({ tab: 'team', team: teamId, pt: periodType, period });
  if (year) q.set('year', year);
  return `/dashboard?${q.toString()}`;
}
