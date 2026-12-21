// =====================================================
// CompanyDashboardPage — 全社ダッシュボード（ダッシュボード「全社」タブ）
// 期間切替（月次/四半期/年間）で手数料カードと目標達成ペースの集計単位を切り替える
// =====================================================
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppStore } from '../store';
import { TeamProgressTable } from '../components/sales/TeamProgressTable';
import { PeriodSwitcher } from '../components/sales/PeriodSwitcher';
import { PeriodAchievementStrip } from '../components/sales/PeriodAchievementStrip';
import { sumTeamMonthlyTargets } from '../features/dashboard/stripCards';
import { fiscalPeriodsOfYear, type PeriodType } from '../utils/salesPeriod';
import { RankSalesStackedBar } from '../features/dashboard/RankSalesStackedBar';
import { SalesActivityKpis } from "../features/dashboard/SalesActivityKpis";
import { CommissionTargetCard } from "../features/dashboard/CommissionTargetCard";
import { SalesPaceChart } from "../features/dashboard/SalesPaceChart";

/** 年・期間種別 → 表示する period 文字列（当月/当四半期を基準に、年だけ差し替える） */
function companyPeriod(year: number, pt: PeriodType, rawPeriod: string | null): string {
  if (pt === 'annual') return String(year);
  // year は年度。選択肢は年度内（月次 4月〜翌3月 / 四半期 Q2〜翌Q1）
  const options = fiscalPeriodsOfYear(year, pt);
  if (rawPeriod && options.includes(rawPeriod)) return rawPeriod;
  const now = new Date();
  const cur = pt === 'monthly'
    ? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    : `${now.getFullYear()}-Q${Math.floor(now.getMonth() / 3) + 1}`;
  return options.includes(cur) ? cur : options[0];
}

export function CompanyDashboardPage() {
  const teams = useAppStore(s => s.teams);
  const users = useAppStore(s => s.users);
  const policies = useAppStore(s => s.policies);
  const salesTargets = useAppStore(s => s.salesTargets);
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
  const monthOptions = fiscalPeriodsOfYear(year, pt);
  // 全社 = 全チームのメンバー合計（目標も各チーム月次目標の合計）
  const ownerIds = useMemo(() => {
    const ids = new Set(teams.flatMap(t => t.memberIds));
    return users.filter(u => ids.has(u.id) && (u.role === 'general' || u.role === 'manager')).map(u => u.id);
  }, [teams, users]);
  const monthTarget = useMemo(() => sumTeamMonthlyTargets(salesTargets, teams.map(t => t.id)), [salesTargets, teams]);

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
      <div className="mt-4"><SalesActivityKpis scope="company" periodType={pt} period={period} /></div>
      <SalesPaceChart scope="company" periodType={pt} period={period} />
      <RankSalesStackedBar scope="company" periodType={pt} period={period} />
      <div className="mb-4" data-testid="company-achievement-strip">
        <PeriodAchievementStrip policies={policies} ownerIds={ownerIds} monthTarget={monthTarget} year={year} periodType={pt} period={period} testId="company-strip" />
      </div>
      {/* チーム数が増えると縦に伸びるため最下段に置く */}
      <TeamProgressTable teams={teams} periodType={pt} period={period} />
    </div>
  );
}
