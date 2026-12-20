// todoDueDateClass.ts - 日報詳細の ToDo 期限日の文字色
// 期限切れ行(red-50)・今日期限行(amber-50)の背景上でも WCAG 4.5:1 を満たす色を返す
export function todoDueDateClass(isOverdue: boolean, isDueToday: boolean): string {
  if (isOverdue) return 'text-red-700';
  if (isDueToday) return 'text-amber-800';
  return 'text-gray-500';
}
