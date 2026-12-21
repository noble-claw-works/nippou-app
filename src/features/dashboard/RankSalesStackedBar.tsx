// =====================================================
// RankSalesStackedBar — ランク別・月別売上の積み上げ棒グラフ
// =====================================================
import { useEffect, useState } from 'react';
import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { formatMillionYen } from '../salesPerf/lib/format';
import {
  RANK_SALES_TITLES, STACK_ORDER, DISPLAY_ORDER, getRankSalesData, isForecastMonthIndex, X_AXIS_INTERVAL, formatMonthTick,
  type RankSalesScope,
} from './rankSalesDummy';

const FORECAST_OPACITY = 0.35;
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

interface TooltipEntry { dataKey?: string | number; value?: number }
interface TipProps { active?: boolean; payload?: TooltipEntry[]; label?: string; forecastMonths?: string[] }

function RankTooltip({ active, payload, label, forecastMonths = [] }: TipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const forecast = label !== undefined && forecastMonths.includes(label);
  const val = (k: string) => payload.find(p => p.dataKey === k)?.value ?? 0;
  const uncontracted = val('S') + val('A') + val('B') + val('C');
  const total = uncontracted + val('contract');
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-medium text-gray-700 mb-1">
        {label}{forecast && <span className="ml-1 text-gray-600">（見込み）</span>}
      </p>
      {DISPLAY_ORDER.map(r => (
        <div key={r.key} className="flex items-center gap-2">
          <span style={{ color: r.color }}>■</span>
          <span className="text-gray-600">{r.label}:</span>
          <span className="font-medium text-gray-800">{formatMillionYen(val(r.key))}</span>
        </div>
      ))}
      <div className="border-t border-gray-100 mt-1 pt-1 flex justify-between gap-4">
        <span className="text-gray-500">未契約計（S〜C）</span>
        <span className="font-medium text-gray-800">{formatMillionYen(uncontracted)}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-gray-500">月合計</span>
        <span className="font-medium text-gray-800">{formatMillionYen(total)}</span>
      </div>
    </div>
  );
}

export function RankSalesStackedBar({ scope, height = 300 }: { scope: RankSalesScope; height?: number }) {
  const data = getRankSalesData(scope);
  const title = RANK_SALES_TITLES[scope];
  const narrow = useIsNarrow();
  const forecastMonths = data.filter((_, i) => isForecastMonthIndex(i)).map(m => m.month);
  return (
    <section
      className="bg-white border border-gray-200 rounded-xl p-4"
      data-testid={`rank-sales-${scope}`}
    >
      <div className="flex items-baseline justify-between mb-2">
        <h2 className="text-sm font-bold text-gray-900">{title}</h2>
        <span className="text-xs text-gray-600">デモ用ダミーデータ・年度順（4月〜3月）</span>
      </div>
      <div className="w-full" style={{ height }} role="img" aria-label={title}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
            <XAxis
              dataKey="month"
              interval={X_AXIS_INTERVAL}
              tickFormatter={(v: string) => formatMonthTick(v, narrow)}
              tick={{ fontSize: narrow ? 10 : 11, fill: '#6b7280' }} tickLine={false} axisLine={{ stroke: '#e5e7eb' }} />
            <YAxis
              tickFormatter={v => formatMillionYen(Number(v), 0)}
              tick={{ fontSize: 11, fill: '#6b7280' }}
              tickLine={false}
              axisLine={false}
              width={72}
            />
            <Tooltip content={<RankTooltip forecastMonths={forecastMonths} />} />
            {STACK_ORDER.map((r, i) => (
              <Bar
                key={r.key}
                dataKey={r.key}
                name={r.label}
                stackId="rank"
                fill={r.color}
                radius={i === STACK_ORDER.length - 1 ? [2, 2, 0, 0] : [0, 0, 0, 0]}
              >
                {data.map((m, i) => (
                  <Cell key={m.month} fillOpacity={isForecastMonthIndex(i) ? FORECAST_OPACITY : 1} />
                ))}
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-gray-700" data-testid="rank-sales-legend">
        {DISPLAY_ORDER.map(r => (
          <span key={r.key}><span style={{ color: r.color }}>■</span> {r.label}</span>
        ))}
        <span className="text-gray-600" data-testid="rank-sales-forecast-note">
          <span className="inline-flex items-center gap-px mr-1 align-middle" data-testid="rank-sales-forecast-swatch" aria-hidden="true">
            {STACK_ORDER.slice().reverse().map(r => (
              <span
                key={r.key}
                data-swatch={r.key}
                className="inline-block w-2 h-2.5"
                style={{ backgroundColor: r.color, opacity: FORECAST_OPACITY }}
              />
            ))}
          </span>
          12月〜3月は見込み
        </span>
      </div>
    </section>
  );
}
