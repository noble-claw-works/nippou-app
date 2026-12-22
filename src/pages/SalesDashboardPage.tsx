// =====================================================
// SalesDashboardPage — 個人用営業進捗ダッシュボード
// =====================================================
import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppStore } from '../store';
import { PeriodSwitcher } from '../components/sales/PeriodSwitcher';
import { PersonSelector } from '../components/sales/PersonSelector';
import { AchievementCardRow } from '../components/sales/AchievementCardRow';
import { TargetProgressCard } from '../components/sales/TargetProgressCard';
import { ExpectedRevenueCard } from '../components/sales/ExpectedRevenueCard';
import { RecentPoliciesPanel } from '../components/sales/RecentPoliciesPanel';
import { TargetEditModal } from '../components/sales/TargetEditModal';
import { RankSalesStackedBar } from '../features/dashboard/RankSalesStackedBar';
import { getMemberCommissionInput } from "../features/dashboard/memberCommissionDummy";
import { SalesActivityKpis } from "../features/dashboard/SalesActivityKpis";
import { CommissionTargetCard } from "../features/dashboard/CommissionTargetCard";
import { SalesPaceChart } from "../features/dashboard/SalesPaceChart";
import { getScopeUsers } from '../utils/salesMetrics';
import { toPeriod } from '../utils/salesPeriod';
import type { PeriodType } from '../utils/salesPeriod';

export function SalesDashboardPage() {
  const {
    currentRole,
    currentUserId,
    users,
    teams,
    policies,
    opportunities,
    salesTargets,
    getTarget,
  } = useAppStore();

  const [searchParams, setSearchParams] = useSearchParams();
  const [showEditModal, setShowEditModal] = useState(false);

  // URL クエリから状態を復元
  const year = Number(searchParams.get('year') ?? new Date().getFullYear());
  const periodType = (searchParams.get('pt') as PeriodType) ?? 'monthly';
  const rawPeriod = searchParams.get('period');
  const selectedPeriod = rawPeriod ?? toPeriod(new Date(), periodType);
  const targetUserId = searchParams.get('user') ?? currentUserId;

  // 権限: general は本人固定
  // 役割切替後の本人（管理者・経営者など営業対象外）も選択肢に含め、見出し・select・数字の対象者を一致させる
  const scopeUsers = useMemo(() => {
    const list = getScopeUsers(currentRole, currentUserId, users, teams);
    const self = users.find(u => u.id === currentUserId);
    return self && !list.some(u => u.id === self.id) ? [self, ...list] : list;
  }, [currentRole, currentUserId, users, teams]);

  // general が存在しないユーザーを指定してきた場合は本人にフォールバック
  const validUserId = scopeUsers.some(u => u.id === targetUserId)
    ? targetUserId
    : currentUserId;

  const targetUser = users.find(u => u.id === validUserId);
  // 営業手数料データを持たない対象者（管理者・経営者の本人など）は他人の数字を代用せず「データなし」を表示
  const hasCommissionData = getMemberCommissionInput(validUserId, 'annual') !== null;

  const setYear = (y: number) =>
    setSearchParams(p => { const n = new URLSearchParams(p); n.set('year', String(y)); return n; });

  const setPeriodType = (pt: PeriodType) =>
    setSearchParams(p => {
      const n = new URLSearchParams(p);
      n.set('pt', pt);
      // period を新しい periodType の当期にリセット
      n.set('period', toPeriod(new Date(), pt));
      return n;
    });

  const setSelectedPeriod = (period: string) =>
    setSearchParams(p => { const n = new URLSearchParams(p); n.set('period', period); return n; });

  const setTargetUser = (uid: string) =>
    setSearchParams(p => { const n = new URLSearchParams(p); n.set('user', uid); return n; });

  // ownerIds は対象ユーザー1人分
  const ownerIds = [validUserId];

  const currentTarget = getTarget('individual', validUserId, periodType, selectedPeriod);

  const canEditTarget =
    currentRole === 'manager' || currentRole === 'executive' || currentRole === 'admin';

  return (
    <div className="w-full px-4 py-4">
      {/* ヘッダー */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h1 className="text-lg font-bold text-gray-900">🎯 営業進捗</h1>
        {targetUser && (
          <span className="text-sm font-semibold text-blue-700 bg-blue-50 rounded-full px-2.5 py-0.5" data-testid="personal-subject">
            {targetUser.name}さん{validUserId === currentUserId ? '（本人）' : ''}
          </span>
        )}
        <div className="flex-1" />
        <PeriodSwitcher
          year={year}
          periodType={periodType}
          onYearChange={setYear}
          onPeriodTypeChange={setPeriodType}
        />
        <PersonSelector
          users={scopeUsers}
          selectedUserId={validUserId}
          onChange={setTargetUser}
        />
      </div>

      {/* ランク別 月次売上 */}
      {!hasCommissionData && (
        <p className="mb-4 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600" data-testid="personal-no-commission">
          {targetUser?.name ?? 'この対象者'}さんには手数料の目標・実績データがありません（営業担当ではないため）。対象者を切り替えると他のメンバーの数字を確認できます。
        </p>
      )}
      <div className="mb-4" hidden={!hasCommissionData}>
        {hasCommissionData && <>
        <CommissionTargetCard
          scope="personal"
          periodType={periodType}
          period={selectedPeriod}
          input={getMemberCommissionInput(validUserId, periodType, selectedPeriod) ?? undefined}
          subject={targetUser ? `${targetUser.name}さん` : undefined}
        />
        <div className="mt-4"><SalesActivityKpis scope="personal" periodType={periodType} period={selectedPeriod} input={getMemberCommissionInput(validUserId, periodType, selectedPeriod) ?? undefined} subject={targetUser ? `${targetUser.name}さん` : undefined} /></div>
        <SalesPaceChart scope="personal" periodType={periodType} period={selectedPeriod} />
        <RankSalesStackedBar scope="personal" periodType={periodType} period={selectedPeriod} />
        </>}
      </div>

      {/* 達成カードレーン (最重要 UI) */}
      <div className="mb-4">
        <AchievementCardRow
          policies={policies}
          ownerIds={ownerIds}
          salesTargets={salesTargets}
          targetOwnerId={validUserId}
          targetScope="individual"
          year={year}
          periodType={periodType}
          selectedPeriod={selectedPeriod}
          onSelectPeriod={setSelectedPeriod}
        />
      </div>

      {/* 詳細パネル群 */}
      <div className="space-y-3">
        <TargetProgressCard
          policies={policies}
          ownerIds={ownerIds}
          target={currentTarget}
          periodType={periodType}
          period={selectedPeriod}
          canEditTarget={canEditTarget}
          onEditTarget={() => setShowEditModal(true)}
        />

        <ExpectedRevenueCard opportunities={opportunities} ownerIds={ownerIds} />

        <RecentPoliciesPanel
          policies={policies}
          ownerIds={ownerIds}
          periodType={periodType}
          period={selectedPeriod}
        />
      </div>

      {/* 目標設定モーダル */}
      {showEditModal && (
        <TargetEditModal
          scope="individual"
          ownerId={validUserId}
          ownerName={targetUser?.name ?? ''}
          initialPeriodType={periodType}
          initialPeriod={selectedPeriod}
          onClose={() => setShowEditModal(false)}
        />
      )}
    </div>
  );
}
