// =====================================================
// MemberRankingTable — メンバー別 目標進捗（手数料）ランキング
// 順位は目標進捗の達成率（合計(見込有) ÷ 目標）の高い順。行クリック/Enter でそのメンバーの個人ページへ。
// =====================================================
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { Policy, SalesTarget, User } from '../../types';
import type { PeriodType } from '../../utils/salesPeriod';
import { calcAchievement, achievementRate } from '../../utils/salesMetrics';
import { getMemberCommissionInput, progressRate } from '../../features/dashboard/memberCommissionDummy';
import { TargetProgressCells } from './TargetProgressCells';
import { PROGRESS_HEADERS, memberPageUrl } from './progressHelpers';

interface Props {
  members: User[];
  policies: Policy[];
  salesTargets: SalesTarget[];
  periodType: PeriodType;
  period: string;
}

export function MemberRankingTable({ members, policies, salesTargets, periodType, period }: Props) {
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const year = sp.get('year');

  const rows = members
    .map(u => {
      const ach = calcAchievement(policies, [u.id], periodType, period);
      const target = salesTargets.find(
        t => t.scope === 'individual' && t.ownerId === u.id && t.periodType === periodType && t.period === period,
      );
      const input = getMemberCommissionInput(u.id, periodType, period);
      return {
        user: u,
        input,
        rate: input ? progressRate(input) : -1,
        policyCount: ach.policyCount,
        targetCount: target?.targetPolicyCount ?? 0,
        countRate: achievementRate(ach.policyCount, target?.targetPolicyCount ?? 0),
        targetPremium: target?.targetPremium ?? 0,
        premRate: achievementRate(ach.premium, target?.targetPremium ?? 0),
      };
    })
    .sort((a, b) => b.rate - a.rate || b.countRate - a.countRate);

  if (rows.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <p className="text-sm text-gray-400">表示対象メンバーがいません</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-1">🏆 メンバー別達成率</h3>
      <p className="text-xs text-gray-400 mb-3">手数料の目標進捗の達成率順。行を選ぶとそのメンバーの個人ページへ移動します。</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-400 border-b border-gray-100">
              <th className="text-left py-1.5 pr-3">順位</th>
              <th className="text-left py-1.5 pr-3">メンバー</th>
              {PROGRESS_HEADERS.map(h => (
                <th key={h} className="text-right py-1.5 pr-3 whitespace-nowrap">{h}</th>
              ))}
              <th className="text-right py-1.5 pr-3">件数</th>
              <th className="text-right py-1.5 pr-3">達成率(件数)</th>
              <th className="text-right py-1.5">達成率(保険料)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const url = memberPageUrl(row.user.id, periodType, period, year);
              return (
                <tr
                  key={row.user.id}
                  data-testid={`member-row-${row.user.id}`}
                  onClick={() => navigate(url)}
                  className="border-b border-gray-50 hover:bg-blue-50 cursor-pointer transition-colors"
                >
                  <td className="py-2 pr-3 text-gray-400 font-medium">#{i + 1}</td>
                  <td className="py-2 pr-3">
                    <Link
                      to={url}
                      onClick={e => e.stopPropagation()}
                      aria-label={`${row.user.name}さんの個人ページを開く`}
                      className="flex items-center gap-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 hover:underline"
                    >
                      <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-medium flex-shrink-0">
                        {row.user.avatarInitials}
                      </span>
                      <span className="text-gray-800 whitespace-nowrap">{row.user.name}</span>
                      <span aria-hidden className="text-gray-300">›</span>
                    </Link>
                  </td>
                  <TargetProgressCells input={row.input} />
                  <td className="py-2 pr-3 text-right text-gray-700 whitespace-nowrap">
                    {row.policyCount}
                    {row.targetCount > 0 && <span className="text-xs text-gray-400"> / {row.targetCount}</span>}
                  </td>
                  <td className="py-2 pr-3 text-right text-xs text-gray-500">{row.targetCount > 0 ? `${row.countRate}%` : '-'}</td>
                  <td className="py-2 text-right text-xs text-gray-500">{row.targetPremium > 0 ? `${row.premRate}%` : '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
