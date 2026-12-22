// =====================================================
// TeamDashboardPage — マネージャー用チーム進捗ダッシュボード
// =====================================================
import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppStore } from '../store';
import { ForbiddenState } from '../components/ui/EmptyState';
import { PeriodSwitcher } from '../components/sales/PeriodSwitcher';
import { AchievementCardRow } from '../components/sales/AchievementCardRow';
import { TeamSummaryCard } from '../components/sales/TeamSummaryCard';
import { MemberRankingTable } from '../components/sales/MemberRankingTable';
import { UnderTargetAlert } from '../components/sales/UnderTargetAlert';
import { TargetEditModal } from '../components/sales/TargetEditModal';
import { RankSalesStackedBar } from '../features/dashboard/RankSalesStackedBar';
import { getTeamCommissionInput } from "../features/dashboard/memberCommissionDummy";
import { SalesActivityKpis } from "../features/dashboard/SalesActivityKpis";
import { CommissionTargetCard } from "../features/dashboard/CommissionTargetCard";
import { SalesPaceChart } from "../features/dashboard/SalesPaceChart";
import { toPeriod } from '../utils/salesPeriod';
import type { PeriodType } from '../utils/salesPeriod';

export function TeamDashboardPage() {
  const {
    currentRole,
    currentUserId,
    users,
    teams,
    policies,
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
  const teamIdParam = searchParams.get('team');

  // チーム一覧: manager は自チームのみ / executive・admin は全チーム
  const visibleTeams = useMemo(() => {
    if (currentRole === 'manager') {
      return teams.filter(t => t.managerIds.includes(currentUserId));
    }
    return teams;
  }, [currentRole, currentUserId, teams]);

  // general は閲覧禁止 (フックは全て上記に移動済み)
  if (currentRole === 'general') {
    return (
      <div className="px-4 py-8">
        <ForbiddenState />
      </div>
    );
  }

  // URL の team パラメータが最優先（全社タブの行から他チームを開けるよう、上長でも実在チームなら閲覧可）。
  // 無い/不正なときだけ自チーム（先頭の閲覧可能チーム）を既定にする。
  const selectedTeam =
    (teamIdParam ? teams.find(t => t.id === teamIdParam) : undefined) ?? visibleTeams[0];
  const selectedTeamId = selectedTeam?.id ?? '';
  const isOwnTeam = visibleTeams.some(t => t.id === selectedTeamId);
  const selectableTeams =
    selectedTeam && !isOwnTeam ? [...visibleTeams, selectedTeam] : visibleTeams;

  const setYear = (y: number) =>
    setSearchParams(p => { const n = new URLSearchParams(p); n.set('year', String(y)); return n; });

  const setPeriodType = (pt: PeriodType) =>
    setSearchParams(p => {
      const n = new URLSearchParams(p);
      n.set('pt', pt);
      n.set('period', toPeriod(new Date(), pt));
      return n;
    });

  const setSelectedPeriod = (period: string) =>
    setSearchParams(p => { const n = new URLSearchParams(p); n.set('period', period); return n; });

  const setTeam = (teamId: string) =>
    setSearchParams(p => { const n = new URLSearchParams(p); n.set('team', teamId); return n; });

  if (!selectedTeam) {
    return (
      <div className="px-4 py-8">
        <p className="text-sm text-gray-400">所属チームがありません</p>
      </div>
    );
  }

  // チームのメンバー (general/manager の営業職のみ)
  const teamMembers = users.filter(
    u =>
      selectedTeam.memberIds.includes(u.id) &&
      (u.role === 'general' || u.role === 'manager'),
  );
  const memberIds = teamMembers.map(u => u.id);

  const teamTarget = getTarget('team', selectedTeamId, periodType, selectedPeriod);

  // 上長は自チームの目標のみ編集可（他チームは閲覧のみ）
  const canEditTarget = isOwnTeam &&
    (currentRole === 'manager' || currentRole === 'executive' || currentRole === 'admin');

  return (
    <div className="w-full px-4 py-4">
      {/* ヘッダー */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h1 className="text-lg font-bold text-gray-900">📈 チーム進捗</h1>
        <span className="text-sm font-semibold text-blue-700 bg-blue-50 rounded-full px-2.5 py-0.5" data-testid="team-subject">{selectedTeam.name}</span>
        <div className="flex-1" />
        <PeriodSwitcher
          year={year}
          periodType={periodType}
          onYearChange={setYear}
          onPeriodTypeChange={setPeriodType}
        />
        {/* チームセレクタ */}
        {selectableTeams.length > 1 && (
          <select
            value={selectedTeamId}
            onChange={e => setTeam(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {selectableTeams.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        )}
      </div>

      {/* ランク別 月次売上 */}
      <div className="mb-4">
        <CommissionTargetCard
          scope="team"
          periodType={periodType}
          period={selectedPeriod}
          input={getTeamCommissionInput(selectedTeamId, periodType, selectedPeriod) ?? undefined}
          subject={selectedTeam.name}
        />
        <div className="mt-4"><SalesActivityKpis scope="team" periodType={periodType} period={selectedPeriod} input={getTeamCommissionInput(selectedTeamId, periodType, selectedPeriod) ?? undefined} subject={selectedTeam.name} /></div>
        <SalesPaceChart scope="team" periodType={periodType} period={selectedPeriod} />
        <RankSalesStackedBar scope="team" periodType={periodType} period={selectedPeriod} />
      </div>

      {/* チーム集計 達成カードレーン */}
      <div className="mb-4">
        <AchievementCardRow
          policies={policies}
          ownerIds={memberIds}
          salesTargets={salesTargets}
          targetOwnerId={selectedTeamId}
          targetScope="team"
          year={year}
          periodType={periodType}
          selectedPeriod={selectedPeriod}
          onSelectPeriod={setSelectedPeriod}
        />
      </div>

      {/* チームサマリーカード */}
      <div className="space-y-3">
        <TeamSummaryCard
          team={selectedTeam}
          policies={policies}
          target={teamTarget}
          periodType={periodType}
          period={selectedPeriod}
          canEditTarget={canEditTarget}
          onEditTarget={() => setShowEditModal(true)}
        />

        {/* 未達アラート */}
        <UnderTargetAlert
          members={teamMembers}
          policies={policies}
          salesTargets={salesTargets}
          periodType={periodType}
          period={selectedPeriod}
        />

      </div>

      {/* 目標設定モーダル */}
      {showEditModal && (
        <TargetEditModal
          scope="team"
          ownerId={selectedTeamId}
          ownerName={selectedTeam.name}
          initialPeriodType={periodType}
          initialPeriod={selectedPeriod}
          onClose={() => setShowEditModal(false)}
        />
      )}

      {/* メンバー別 目標進捗: 人数が増えると縦に伸びるため最下段に置く */}
      <div className="mt-3" data-testid="team-member-table-section">
        <MemberRankingTable
          members={teamMembers}
          policies={policies}
          salesTargets={salesTargets}
          periodType={periodType}
          period={selectedPeriod}
        />
      </div>
    </div>
  );
}
