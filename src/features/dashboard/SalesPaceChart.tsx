// =====================================================
// SalesPaceChart — 売上 目標達成ペース（累積確定 vs 目標按分ライン）
// =====================================================
import { useEffect, useState } from 'react';
import {
  ComposedChart, Bar, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { formatMillionYen } from '../salesPerf/lib/format';
import { X_AXIS_INTERVAL, formatMonthTick } from './rankSalesDummy';
import {
  calcPaceSummary, SALES_PACE_SCOPE_LABEL,
  type SalesPaceScope, type PacePoint,
} from './salesPaceDummy';
import { getPeriodSeries, pickTicks, tickText, type Granularity } from './periodSplit';
import type { PeriodType } from '../../utils/salesPeriod';

/** 粒度ごとの表記（年間=月 / 四半期=週 / 月次=日） */
const UNIT: Record<Granularity, { bar: string; latest: string }> = {
  month: { bar: '月次', latest: '最新月' },
  week: { bar: '週次', latest: '最新週' },
  day: { bar: '日次', latest: '最新日' },
};

const COLOR_OK = '#15803d';
const COLOR_WARN = '#b45309';
export const COLOR_CUM = '#1e3a8a'; // 累積線・左軸（白地 10.6:1）
export const COLOR_BAR = '#7c3aed'; // 月次棒・右軸（白地 5.7:1）
export const COLOR_BAR_TEXT = '#6d28d9'; // 右軸の数字（白地 7.1:1）
const COLOR_PACE = '#6b7280'; // 目標ペース破線（白地 4.8:1）
export const COLOR_LAG = '#c2410c'; // 遅れの面（白地 5.2:1）
export const BAR_AXIS_ID = 'monthly';
export const LINE_AXIS_ID = 'cumulative';
/** 右軸（月次）の上限 = 月次最大 × この倍率 → 棒がグラフ下半分程度に収まる */
export const BAR_AXIS_HEADROOM = 2.8;
const NARROW_PX = 640;

function useIsNarrow(): boolean {
  const get = () => typeof window !== 'undefined' && window.innerWidth < NARROW_PX;
  const [narrow, setNarrow] = useState(get);
  useEffect(() => {
    const on = () => setNarrow(get());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return narrow;
}

/** 軸の数字（百万円）。小さい値（週・日）は小数も出す */
const millions = (v: number, dec = 0) => (dec === 0 ? String(Math.round(v / 1_000_000)) : (v / 1_000_000).toFixed(dec).replace(/\.?0+$/, ''));
const decimalsFor = (max: number) => (max < 1_000_000 ? 2 : max < 10_000_000 ? 1 : 0);

const yen = (v: number) => '¥' + Math.round(Math.abs(v)).toLocaleString('ja-JP');
const sign = (v: number) => (v >= 0 ? '+' : '−');

interface TipProps { active?: boolean; payload?: { payload: PacePoint }[]; label?: string; barName?: string; suffix?: string }

function PaceTooltip({ active, payload, label, barName = '月次確定売上（右軸）', suffix = '' }: TipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  const rows: [string, string][] = [
    [barName, p.monthly === null ? '−（未確定）' : formatMillionYen(p.monthly)],
    ['累積確定売上（左軸）', p.cumulative === null ? '−（未確定）' : formatMillionYen(p.cumulative)],
    ['目標ペース（累積）', formatMillionYen(p.pace)],
    ['差額', p.diff === null ? '−' : sign(p.diff) + formatMillionYen(Math.abs(p.diff))],
  ];
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-medium text-gray-700 mb-1">{label}{suffix}</p>
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4">
          <span className="text-gray-500">{k}</span>
          <span
            className="font-medium text-gray-800 tabular-nums"
            style={k === '差額' && p.diff !== null ? { color: p.diff >= 0 ? COLOR_OK : COLOR_WARN } : undefined}
          >
            {v}
          </span>
        </div>
      ))}
    </div>
  );
}

interface Props {
  scope: SalesPaceScope;
  height?: number;
  /** 期間種別（省略=年間=12か月）。四半期=週別 / 月次=日別 */
  periodType?: PeriodType;
  /** 'YYYY-MM' | 'YYYY-Qn' | 'YYYY' */
  period?: string;
}

export function SalesPaceChart({ scope, height = 320, periodType = 'annual', period = '' }: Props) {
  const series = getPeriodSeries(scope, periodType, period);
  const data = series.points;
  const g = series.granularity;
  const unit = UNIT[g];
  const barName = `${unit.bar}確定売上（右軸）`;
  const narrow = useIsNarrow();
  const ticks = pickTicks(series, narrow);
  const s = calcPaceSummary(data);
  const accent = s?.ahead ? COLOR_OK : COLOR_WARN;
  const label = SALES_PACE_SCOPE_LABEL[scope];
  const maxMonthly = Math.max(...data.map(p => p.monthly ?? 0));
  const barRaw = maxMonthly * BAR_AXIS_HEADROOM;
  const barStep = barRaw < 2_000_000 ? 100_000 : 1_000_000; // 日・週は小さいので刻みを細かく
  const barMax = Math.max(barStep, Math.ceil(barRaw / barStep) * barStep);
  const leftMax = Math.max(...data.map(p => Math.max(p.pace, p.cumulative ?? 0)));
  const leftDec = decimalsFor(leftMax);
  const barDec = decimalsFor(barMax);
  const barSize = g === 'day' ? (narrow ? 5 : 10) : g === 'week' ? (narrow ? 12 : 22) : narrow ? 14 : 24;
  const lastIdx = data.reduce((acc, p, i) => (p.cumulative !== null ? i : acc), -1);
  const renderCumDot = (props: { cx?: number; cy?: number; index?: number; value?: number | null }) => {
    const { cx, cy, index, value } = props;
    if (cx === undefined || cy === undefined || value === null || value === undefined) return <g key={index} />;
    if (index !== lastIdx) return <circle key={index} cx={cx} cy={cy} r={g === 'month' ? 5 : 3} fill={COLOR_CUM} stroke="#fff" strokeWidth={g === 'month' ? 2 : 1} />;
    return (
      <g key={index} data-testid="sales-pace-last-point">
        <circle cx={cx} cy={cy} r={10} fill={COLOR_CUM} fillOpacity={0.2} />
        <circle cx={cx} cy={cy} r={7} fill={COLOR_CUM} stroke="#fff" strokeWidth={2.5} />
        <text x={cx} y={cy - 16} textAnchor="end" fontSize={12} fontWeight={700} fill={COLOR_CUM}>
          {formatMillionYen(value)}
        </text>
      </g>
    );
  };
  const title = `売上 目標達成ペース（${label}）`;
  const subtitle = periodType === 'annual' ? 'デモ用ダミーデータ・年度順（4月〜3月）' : `デモ用ダミーデータ・${series.caption}`;

  return (
    <section
      className="bg-white border border-gray-200 rounded-xl shadow-sm p-4"
      data-testid={`sales-pace-${scope}`}
      data-scope={scope}
    >
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2 mb-2">
        <div>
          <h2 className="text-sm font-bold text-gray-900">{title}</h2>
          <span className="text-xs text-gray-600">{subtitle}</span>
        </div>
        {!s && (
          <div data-testid="sales-pace-empty" className="rounded-lg px-3 py-2 text-xs bg-gray-50 text-gray-700">
            この期間は確定した実績がまだありません（目標ペースのみ表示）
          </div>
        )}
        {s && (
          <div
            data-testid="sales-pace-status"
            data-ahead={s.ahead ? 'true' : 'false'}
            className="rounded-lg px-3 py-2 text-xs md:text-right"
            style={{ backgroundColor: s.ahead ? '#f0fdf4' : '#fffbeb' }}
          >
            <div className="text-gray-600 tabular-nums">
              {unit.latest}({s.month}) 時点 累積 <b className="text-gray-900">{yen(s.cumulative)}</b>
              {' / '}ペース <b className="text-gray-900">{yen(s.pace)}</b>
            </div>
            <div className="font-bold text-sm tabular-nums" style={{ color: accent }}>
              → ペース比 {sign(s.ratioPct)}{Math.abs(s.ratioPct).toFixed(1)}% {s.ahead ? '先行' : '遅れ'}
            </div>
          </div>
        )}
      </div>
      <div className="w-full" style={{ height }} role="img" aria-label={title}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ComposedChart data={data} margin={{ top: 24, right: 4, bottom: 4, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
            <XAxis
              dataKey="month" interval={X_AXIS_INTERVAL} ticks={ticks}
              tickFormatter={(v: string) => (g === 'month' ? formatMonthTick(v, narrow) : tickText(g, v))}
              tick={{ fontSize: 11, fill: '#4b5563' }} tickLine={false} axisLine={{ stroke: '#d1d5db' }}
            />
            <YAxis
              yAxisId={LINE_AXIS_ID} orientation="left" domain={[0, 'auto']}
              tickFormatter={v => millions(Number(v), leftDec)}
              tick={{ fontSize: 11, fill: COLOR_CUM, fontWeight: 600 }}
              tickLine={false} axisLine={false} width={narrow ? 30 : 36} allowDecimals
              label={narrow ? undefined : { value: '累積（百万円）', angle: -90, position: 'insideLeft', fill: COLOR_CUM, fontSize: 11, fontWeight: 600, style: { textAnchor: 'middle' } }}
            />
            <YAxis
              yAxisId={BAR_AXIS_ID} orientation="right" domain={[0, barMax]}
              tickFormatter={v => millions(Number(v), barDec)}
              tick={{ fontSize: 11, fill: COLOR_BAR_TEXT, fontWeight: 600 }}
              tickLine={false} axisLine={false} width={narrow ? 26 : 32}
              label={narrow ? undefined : { value: `${unit.bar}（百万円）`, angle: 90, position: 'insideRight', fill: COLOR_BAR_TEXT, fontSize: 11, fontWeight: 600, style: { textAnchor: 'middle' } }}
            />
            <Tooltip content={<PaceTooltip barName={barName} suffix={g === 'week' ? '週' : g === 'day' ? '' : ''} />} />
            <Legend iconSize={10} formatter={(v: string) => <span style={{ color: '#374151' }}>{v}</span>} wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
            {/* 先行（累積>ペース）= 緑、遅れ（累積<ペース）= 橙。透明ベース + 差分の積み上げ（左軸） */}
            <Area yAxisId={LINE_AXIS_ID} dataKey="base" stackId="lead" stroke="none" fill="transparent" legendType="none" isAnimationActive={false} connectNulls={false} />
            <Area yAxisId={LINE_AXIS_ID} dataKey="lead" stackId="lead" stroke="none" fill={COLOR_OK} fillOpacity={0.3} legendType="none" isAnimationActive={false} connectNulls={false} />
            <Area yAxisId={LINE_AXIS_ID} dataKey="base" stackId="lag" stroke="none" fill="transparent" legendType="none" isAnimationActive={false} connectNulls={false} />
            <Area yAxisId={LINE_AXIS_ID} dataKey="lag" stackId="lag" stroke="none" fill={COLOR_LAG} fillOpacity={0.3} legendType="none" isAnimationActive={false} connectNulls={false} />
            <Bar yAxisId={BAR_AXIS_ID} dataKey="monthly" name={barName} fill={COLOR_BAR} fillOpacity={0.85} barSize={barSize} radius={[3, 3, 0, 0]} isAnimationActive={false} />
            <Line yAxisId={LINE_AXIS_ID} dataKey="pace" name="目標ペース（累積）" stroke={COLOR_PACE} strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
            <Line
              yAxisId={LINE_AXIS_ID} dataKey="cumulative" name="累積確定売上（左軸）" stroke={COLOR_CUM} strokeWidth={4}
              dot={renderCumDot} activeDot={{ r: 8 }}
              connectNulls={false} isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default SalesPaceChart;
