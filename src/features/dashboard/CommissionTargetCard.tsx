// 手数料 目標進捗カード (半円ゲージ + KPI5項目 + 積み上げバー/目標線)
import {
  RadialBarChart, RadialBar, PolarAngleAxis,
  BarChart, Bar, XAxis, YAxis, ReferenceLine, ResponsiveContainer,
} from 'recharts';
import {
  COMMISSION_SCOPE_LABEL, calcCommissionSummary,
  type CommissionInput, type CommissionScope,
} from './commissionDummy';
import { getCommissionInput, COMMISSION_PERIOD_LABEL } from './commissionPeriod';
import type { PeriodType } from '../../utils/salesPeriod';

export interface CommissionTargetCardProps {
  scope: CommissionScope;
  /** 期間種別（省略=年間=従来表示）。目標は 月=年間÷12 / 四半期=年間÷4 */
  periodType?: PeriodType;
  /** 'YYYY-MM' | 'YYYY-Qn' | 'YYYY' */
  period?: string;
  /** 入力の差し替え（メンバー／チーム別表示用）。省略 = scope のダミー */
  input?: CommissionInput;
  /** 見出しの対象名（例: '霧島 遥さん'）。省略 = scope のラベル */
  subject?: string;
}

const yen = (v: number) => '¥' + Math.abs(v).toLocaleString('ja-JP');
const pct = (v: number) => v.toFixed(2) + '%';

const COLOR_CONFIRMED = '#2563eb';
const COLOR_FORECAST = '#93c5fd';
const COLOR_OK = '#15803d';
const COLOR_WARN = '#b45309';

export function CommissionTargetCard({ scope, periodType = 'annual', period = '', input, subject }: CommissionTargetCardProps) {
  const s = calcCommissionSummary(input ?? getCommissionInput(scope, periodType, period));
  const accent = s.achieved ? COLOR_OK : COLOR_WARN;
  const gaugeValue = Math.min(s.achievementRate, 100);
  const barMax = Math.max(s.total, s.target) * 1.08;

  const kpis: { label: string; value: string; sub?: string }[] = [
    { label: '目標', value: yen(s.target) },
    { label: '確定', value: yen(s.confirmed), sub: '対目標 ' + pct(s.confirmedRate) + '（確定のみ）' },
    { label: '見込', value: yen(s.forecast), sub: '合計 − 確定' },
    { label: '合計(見込有)', value: yen(s.total) },
  ];

  return (
    <section
      className="bg-white border border-gray-200 rounded-xl shadow-sm p-5"
      data-testid="commission-target-card"
      data-scope={scope}
      data-period-type={periodType}
    >
      <h3 className="text-base font-semibold text-gray-800 mb-4">
        手数料 目標進捗（{subject ?? COMMISSION_SCOPE_LABEL[scope]}）
        {periodType !== 'annual' && (
          <span className="ml-2 text-xs font-normal text-gray-600" data-testid="commission-period">
            {COMMISSION_PERIOD_LABEL[periodType]} {period}
          </span>
        )}
      </h3>

      <div className="flex flex-col md:flex-row gap-6 items-center">
        <div className="relative shrink-0" style={{ width: 240, height: 140 }}>
          <RadialBarChart
            width={240}
            height={140}
            cx={120}
            cy={125}
            innerRadius={90}
            outerRadius={115}
            startAngle={180}
            endAngle={0}
            barSize={22}
            data={[{ name: '達成率', value: gaugeValue }]}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} angleAxisId={0} />
            <RadialBar
              dataKey="value"
              angleAxisId={0}
              cornerRadius={11}
              fill={accent}
              background={{ fill: '#f1f5f9' }}
            />
          </RadialBarChart>
          <div className="absolute inset-x-0 bottom-0 text-center">
            <div className="text-3xl font-bold tabular-nums" style={{ color: accent }} data-testid="commission-rate">
              {pct(s.achievementRate)}
            </div>
            <div className="text-xs text-gray-500">対目標比</div>
            <div className="text-[11px] text-gray-500" data-testid="commission-rate-note">合計（見込み含む）÷目標</div>
          </div>
        </div>

        <div className="flex-1 w-full">
          <div className="mb-3">
            <span
              data-testid="commission-badge"
              className="inline-block text-xs font-semibold rounded-full px-3 py-1 text-white"
              style={{ backgroundColor: accent }}
            >
              {s.achieved ? '🎯 目標達成' : '目標未達'}
            </span>
          </div>
          <dl className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {kpis.map(k => (
              <div key={k.label} className="rounded-lg bg-gray-50 px-3 py-2">
                <dt className="text-xs text-gray-500">{k.label}</dt>
                <dd className="text-lg font-bold text-gray-900 tabular-nums">{k.value}</dd>
                {k.sub && <div className="text-[11px] text-gray-600">{k.sub}</div>}
              </div>
            ))}
            <div className="rounded-lg px-3 py-2" style={{ backgroundColor: s.achieved ? '#f0fdf4' : '#fffbeb' }}>
              <dt className="text-xs text-gray-500">残</dt>
              <dd
                className="text-lg font-bold tabular-nums"
                style={{ color: accent }}
                data-testid="commission-remain"
              >
                {s.achieved ? '目標超過 +' + yen(s.diff) : '目標まで残り ' + yen(s.diff)}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-5">
        <div className="flex items-center gap-4 text-xs text-gray-500 mb-1">
          <span><span style={{ color: COLOR_CONFIRMED }}>■</span> 確定</span>
          <span><span style={{ color: COLOR_FORECAST }}>■</span> 見込</span>
          <span><span className="text-gray-700">┃</span> 目標 {yen(s.target)}</span>
        </div>
        <div style={{ width: '100%', height: 56 }}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart layout="vertical" data={[{ name: '手数料', confirmed: s.confirmed, forecast: s.forecast }]} margin={{ top: 6, right: 24, bottom: 0, left: 0 }}>
              <XAxis type="number" hide domain={[0, barMax]} />
              <YAxis type="category" dataKey="name" hide />
              <Bar dataKey="confirmed" name="確定" stackId="c" fill={COLOR_CONFIRMED} barSize={26} radius={[6, 0, 0, 6]} isAnimationActive={false} />
              <Bar dataKey="forecast" name="見込" stackId="c" fill={COLOR_FORECAST} barSize={26} radius={[0, 6, 6, 0]} isAnimationActive={false} />
              <ReferenceLine x={s.target} stroke="#111827" strokeWidth={2} strokeDasharray="4 2" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}

export default CommissionTargetCard;
