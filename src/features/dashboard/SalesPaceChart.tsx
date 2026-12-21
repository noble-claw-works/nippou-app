// =====================================================
// SalesPaceChart — 売上 目標達成ペース（累積確定 vs 目標按分ライン）
// =====================================================
import {
  ComposedChart, Bar, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { formatMillionYen } from '../salesPerf/lib/format';
import {
  getSalesPaceSeries, calcPaceSummary, SALES_PACE_SCOPE_LABEL,
  type SalesPaceScope, type PacePoint,
} from './salesPaceDummy';

const COLOR_OK = '#16a34a';
const COLOR_WARN = '#d97706';
const COLOR_CUM = '#1d4ed8';
const COLOR_BAR = '#bfdbfe';
const COLOR_PACE = '#6b7280';

const yen = (v: number) => '¥' + Math.round(Math.abs(v)).toLocaleString('ja-JP');
const sign = (v: number) => (v >= 0 ? '+' : '−');

interface TipProps { active?: boolean; payload?: { payload: PacePoint }[]; label?: string }

function PaceTooltip({ active, payload, label }: TipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  const rows: [string, string][] = [
    ['月次確定', p.monthly === null ? '−（未確定）' : formatMillionYen(p.monthly)],
    ['累積確定', p.cumulative === null ? '−（未確定）' : formatMillionYen(p.cumulative)],
    ['目標ペース', formatMillionYen(p.pace)],
    ['差額', p.diff === null ? '−' : sign(p.diff) + formatMillionYen(Math.abs(p.diff))],
  ];
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-medium text-gray-700 mb-1">{label}</p>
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

export function SalesPaceChart({ scope, height = 320 }: { scope: SalesPaceScope; height?: number }) {
  const data = getSalesPaceSeries(scope);
  const s = calcPaceSummary(data);
  const accent = s?.ahead ? COLOR_OK : COLOR_WARN;
  const label = SALES_PACE_SCOPE_LABEL[scope];
  const title = `売上 目標達成ペース（${label}）`;

  return (
    <section
      className="bg-white border border-gray-200 rounded-xl shadow-sm p-4"
      data-testid={`sales-pace-${scope}`}
      data-scope={scope}
    >
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2 mb-2">
        <div>
          <h2 className="text-sm font-bold text-gray-900">{title}</h2>
          <span className="text-xs text-gray-400">デモ用ダミーデータ・年度順（4月〜3月）</span>
        </div>
        {s && (
          <div
            data-testid="sales-pace-status"
            data-ahead={s.ahead ? 'true' : 'false'}
            className="rounded-lg px-3 py-2 text-xs md:text-right"
            style={{ backgroundColor: s.ahead ? '#f0fdf4' : '#fffbeb' }}
          >
            <div className="text-gray-600 tabular-nums">
              最新月({s.month})時点 累積 <b className="text-gray-900">{yen(s.cumulative)}</b>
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
          <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280' }} tickLine={false} axisLine={{ stroke: '#e5e7eb' }} />
            <YAxis
              tickFormatter={v => formatMillionYen(Number(v), 0)}
              tick={{ fontSize: 11, fill: '#6b7280' }}
              tickLine={false}
              axisLine={false}
              width={72}
            />
            <Tooltip content={<PaceTooltip />} />
            <Legend iconSize={8} formatter={(v: string) => <span style={{ color: '#374151' }}>{v}</span>} wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
            {/* 先行区間（累積 > ペース）を淡い緑で塗る: 透明ベース + 差分の積み上げ */}
            <Area dataKey="base" stackId="gap" stroke="none" fill="transparent" legendType="none" isAnimationActive={false} connectNulls={false} />
            <Area dataKey="lead" stackId="gap" stroke="none" fill={COLOR_OK} fillOpacity={0.15} legendType="none" isAnimationActive={false} connectNulls={false} />
            <Bar dataKey="monthly" name="月次確定売上" fill={COLOR_BAR} barSize={22} radius={[3, 3, 0, 0]} isAnimationActive={false} />
            <Line dataKey="pace" name="目標ペース（累積）" stroke={COLOR_PACE} strokeWidth={2} strokeDasharray="6 4" dot={false} isAnimationActive={false} />
            <Line
              dataKey="cumulative" name="累積確定売上" stroke={COLOR_CUM} strokeWidth={3.5}
              dot={{ r: 4, fill: COLOR_CUM, stroke: '#fff', strokeWidth: 1.5 }}
              connectNulls={false} isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default SalesPaceChart;
