// =====================================================
// CompanyDashboardPage — 全社ダッシュボード（ダッシュボード「全社」タブ）
// =====================================================
import { RankSalesStackedBar } from '../features/dashboard/RankSalesStackedBar';
import { CommissionTargetCard } from "../features/dashboard/CommissionTargetCard";

export function CompanyDashboardPage() {
  return (
    <div className="w-full px-4 py-4">
      <h1 className="text-lg font-bold text-gray-900 mb-4">🏢 全社進捗</h1>
      <CommissionTargetCard scope="company" />
      <RankSalesStackedBar scope="company" />
    </div>
  );
}
