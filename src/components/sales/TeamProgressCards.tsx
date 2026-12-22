// =====================================================
// TeamProgressCards — チーム別 目標進捗のカード表示（640px 未満用）。表は列が潰れるため、チームごとに全項目を縦に並べる
// 項目: 順位・チーム名・目標進捗（率）・目標・確定・合計(見込有)。カード/チーム名を押すとチームページへ
// =====================================================
import { Link, useNavigate } from 'react-router-dom';
import type { Team } from '../../types';
import type { CommissionInput } from '../../features/dashboard/commissionDummy';
import { progressRate } from '../../features/dashboard/memberCommissionDummy';
import { progressState, yen } from './progressHelpers';

export interface TeamProgressRow { team: Team; input: CommissionInput | null; rate: number }

export function TeamProgressCards({ rows, urlOf }: { rows: TeamProgressRow[]; urlOf: (teamId: string) => string }) {
  const navigate = useNavigate();
  return (
    <ul className="space-y-2" data-testid="team-progress-cards">
      {rows.map((row, i) => {
        const url = urlOf(row.team.id);
        const input = row.input;
        const rate = input ? progressRate(input) : 0;
        const st = progressState(rate);
        return (
          <li
            key={row.team.id}
            data-testid={`team-row-${row.team.id}`}
            onClick={() => navigate(url)}
            className="min-w-0 cursor-pointer rounded-lg border border-gray-200 p-3 transition-colors hover:bg-blue-50"
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-600">#{i + 1}</span>
              <Link
                to={url}
                onClick={e => e.stopPropagation()}
                aria-label={`${row.team.name}のチームページを開く`}
                className="min-w-0 break-words rounded text-sm font-semibold text-gray-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                {row.team.name} <span aria-hidden className="text-gray-600">›</span>
              </Link>
            </div>
            {input ? (
              <>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-600">目標進捗</span>
                  <span className={`rounded-full px-1.5 py-0.5 text-xs font-medium ${st.badge}`}>{st.label}</span>
                  <span className="ml-auto text-sm font-bold text-gray-800" data-testid="progress-rate">{rate.toFixed(1)}%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(rate))}>
                  <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${Math.min(100, rate)}%` }} />
                </div>
                <dl className="mt-2 grid grid-cols-1 gap-y-1 text-sm">
                  {[['目標', input.target], ['確定', input.confirmed], ['合計(見込有)', input.total]].map(([label, v]) => (
                    <div key={label as string} className="flex justify-between gap-2">
                      <dt className="text-xs text-gray-600">{label}</dt>
                      <dd className="font-medium text-gray-800">{yen(v as number)}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-1 text-right text-[11px] text-gray-600" data-testid="progress-diff">{input.total - input.target >= 0 ? `+${yen(input.total - input.target)} 超過` : `あと ${yen(input.target - input.total)}`}</p>
              </>
            ) : (
              <p className="mt-2 text-xs text-gray-600">目標データなし</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
