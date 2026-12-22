// =====================================================
// TargetProgressCells — 目標進捗（目標・確定・合計・達成率バー）の表セル共通部品
// 手数料 目標進捗カードと同じ考え方（達成率 = 合計(見込有) ÷ 目標。バーは 100% で頭打ち）
// =====================================================
import type { CommissionInput } from '../../features/dashboard/commissionDummy';
import { progressRate } from '../../features/dashboard/memberCommissionDummy';
import { progressState, yen } from './progressHelpers';

/** narrowHide: 狭幅（sm 未満）で 目標・確定・合計 の列を隠し、目標進捗（率）を初期表示で見せる */
export function TargetProgressCells({ input, narrowHide = false }: { input: CommissionInput | null; narrowHide?: boolean }) {
  const hide = narrowHide ? 'hidden sm:table-cell ' : '';
  if (!input) {
    return <td colSpan={4} className="py-2 pr-3 text-center text-xs text-gray-600">目標データなし</td>;
  }
  const rate = progressRate(input);
  const st = progressState(rate);
  const diff = input.total - input.target;
  return (
    <>
      <td className={`${hide}py-2 pr-3 text-right text-gray-700 whitespace-nowrap`}>{yen(input.target)}</td>
      <td className={`${hide}py-2 pr-3 text-right text-gray-700 whitespace-nowrap`}>{yen(input.confirmed)}</td>
      <td className={`${hide}py-2 pr-3 text-right text-gray-700 whitespace-nowrap`}>{yen(input.total)}</td>
      <td className={`py-2 pr-3 ${narrowHide ? 'min-w-[140px]' : 'min-w-[170px]'} sm:min-w-[170px]`}>
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${st.badge}`}>{st.label}</span>
          <span className="text-sm font-bold text-gray-800" data-testid="progress-rate">{rate.toFixed(1)}%</span>
        </div>
        <div className="h-2 rounded-full bg-gray-100 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(rate))}>
          <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${Math.min(100, rate)}%` }} />
        </div>
        <div className="text-[11px] text-gray-600 mt-0.5 text-right">
          {diff >= 0 ? `+${yen(diff)} 超過` : `あと ${yen(-diff)}`}
        </div>
      </td>
    </>
  );
}
