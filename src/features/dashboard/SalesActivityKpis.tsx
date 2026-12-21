// 営業活動指標カード（商談数・LP数・件数・成約率・平均単価 + ステージ別ファネル）
import { COMMISSION_SCOPE_LABEL, type CommissionInput, type CommissionScope } from './commissionDummy';
import { COMMISSION_PERIOD_LABEL } from './commissionPeriod';
import { getSalesActivity } from './salesActivityDummy';
import type { PeriodType } from '../../utils/salesPeriod';

export interface SalesActivityKpisProps {
  scope: CommissionScope;
  periodType?: PeriodType;
  /** 'YYYY-MM' | 'YYYY-Qn' | 'YYYY' */
  period?: string;
  /** メンバー／チーム別の手数料（省略 = scope のダミー） */
  input?: CommissionInput;
  subject?: string;
}

const yen = (v: number) => '¥' + v.toLocaleString('ja-JP');
const pct = (v: number | null) => (v === null ? '－' : v.toFixed(1) + '%');
const num = (v: number) => v.toLocaleString('ja-JP');

export function SalesActivityKpis({ scope, periodType = 'annual', period = '', input, subject }: SalesActivityKpisProps) {
  const a = getSalesActivity(scope, periodType, period, input);
  const kpis: { id: string; label: string; value: string; sub: string }[] = [
    { id: 'meetings', label: '商談数', value: num(a.meetings) + '件', sub: '期間内の商談' },
    { id: 'lifeplans', label: 'LP数', value: num(a.lifeplans) + '件', sub: 'ライフプラン提案 / LP率 ' + pct(a.meetings > 0 ? (a.lifeplans / a.meetings) * 100 : null) },
    { id: 'deals', label: '件数', value: num(a.deals) + '件', sub: '成約（成立）' },
    { id: 'close-rate', label: '成約率', value: pct(a.closeRate), sub: '件数 ÷ 商談数' },
    { id: 'avg-unit', label: '平均単価', value: a.avgUnit === null ? '－' : yen(a.avgUnit), sub: '確定手数料 ÷ 件数（1件あたり）' },
  ];

  return (
    <section
      className="bg-white border border-gray-200 rounded-xl shadow-sm p-5"
      data-testid="sales-activity-kpis"
      data-scope={scope}
      data-period-type={periodType}
    >
      <h3 className="text-base font-semibold text-gray-800 mb-4">
        営業活動指標（{subject ?? COMMISSION_SCOPE_LABEL[scope]}）
        {periodType !== 'annual' && (
          <span className="ml-2 text-xs font-normal text-gray-600">{COMMISSION_PERIOD_LABEL[periodType]} {period}</span>
        )}
      </h3>

      <dl className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {kpis.map(k => (
          <div key={k.id} className="rounded-lg bg-gray-50 px-3 py-2 min-w-0">
            <dt className="text-xs text-gray-600">{k.label}</dt>
            <dd className="text-lg font-bold text-gray-900 tabular-nums break-words" data-testid={'activity-' + k.id}>{k.value}</dd>
            <div className="text-[11px] text-gray-600">{k.sub}</div>
          </div>
        ))}
      </dl>

      <div className="mt-5" data-testid="activity-funnel">
        <div className="text-xs text-gray-600 mb-2">ステージ別の進捗（棒＝商談に対する割合 / 右＝次のステージへ進んだ割合）</div>
        <ul className="space-y-1.5">
          {a.stages.map(s => (
            <li key={s.key} className="grid grid-cols-[3.75rem_1fr_auto] items-center gap-2 text-xs" data-testid={'stage-' + s.key}>
              <span className="text-gray-800 font-medium">{s.label}</span>
              <div className="min-w-0 h-5 rounded bg-gray-100 overflow-hidden">
                <div className="h-full rounded" style={{ width: (s.ofFirst ?? 0).toFixed(1) + '%', backgroundColor: s.color }} />
              </div>
              <span className="text-right tabular-nums text-gray-800 w-28">
                <span className="font-semibold" data-testid={'stage-count-' + s.key}>{num(s.count)}件</span>
                <span className="text-gray-700" data-testid={'stage-next-' + s.key}> {s.toNext === null ? '' : '→' + pct(s.toNext)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default SalesActivityKpis;
