// =====================================================
// CompanyDashboardPage — 全社ダッシュボード（ダッシュボード「全社」タブ）
// 期間切替（月次/四半期/年間）で手数料カードと目標達成ペースの集計単位を切り替える
// =====================================================
import { useSearchParams } from 'react-router-dom';
import { PeriodSwitcher } from '../components/sales/PeriodSwitcher';
import type { PeriodType } from '../utils/salesPeriod';
import { RankSalesStackedBar } from '../features/dashboard/RankSalesStackedBar';
import { CommissionTargetCard } from "../features/dashboard/CommissionTargetCard";
import { SalesPaceChart } from "../features/dashboard/SalesPaceChart";

/** 年・期間種別 → 表示する period 文字列（当月/当四半期を基準に、年だけ差し替える） */
function companyPeriod(year: number, pt: PeriodType, rawPeriod: string | null): string {
  if (pt === 'annual') return String(year);
  if (rawPeriod && rawPeriod.startsWith(String(year)) && (pt === 'quarterly') === rawPeriod.includes('-Q')) return rawPeriod;
  const now = new Date();
  const m = now.getMonth() + 1;
  return pt === 'monthly'
    ? `${year}-${String(m).padStart(2, '0')}`
    : `${year}-Q${Math.floor((m - 1) / 3) + 1}`;
}

export function CompanyDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const year = Number(searchParams.get('year') ?? new Date().getFullYear());
  const pt = ((searchParams.get('pt') as PeriodType) ?? 'monthly');
  const period = companyPeriod(year, pt, searchParams.get('period'));
  const update = (k: string, v: string) =>
    setSearchParams(p => { const n = new URLSearchParams(p); n.set(k, v); return n; });
  const setPeriodType = (next: PeriodType) =>
    setSearchParams(p => {
      const n = new URLSearchParams(p);
      n.set('pt', next);
      n.set('period', companyPeriod(year, next, null));
      return n;
    });
  const monthOptions = pt === 'monthly'
    ? Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)
    : [1, 2, 3, 4].map(q => `${year}-Q${q}`);

  return (
    <div className="w-full px-4 py-4">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h1 className="text-lg font-bold text-gray-900">🏢 全社進捗</h1>
        <div className="flex-1" />
        {pt !== 'annual' && (
          <select
            aria-label="期間"
            value={period}
            onChange={e => update('period', e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-2 py-1 text-gray-700"
            data-testid="company-period-select"
          >
            {monthOptions.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        )}
        <PeriodSwitcher
          year={year}
          periodType={pt}
          onYearChange={y => update('year', String(y))}
          onPeriodTypeChange={setPeriodType}
        />
      </div>
      <CommissionTargetCard scope="company" periodType={pt} period={period} />
      <SalesPaceChart scope="company" periodType={pt} period={period} />
      <RankSalesStackedBar scope="company" periodType={pt} period={period} />
    </div>
  );
}
