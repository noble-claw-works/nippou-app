// =====================================================
// AchievementCardRow — 達成カード横並びレーン
// monthly=12枚 / quarterly=4枚 / annual=1枚
// =====================================================
import { useEffect, useRef } from 'react';
import type { Policy, SalesTarget } from '../../types';
import type { PeriodType } from '../../utils/salesPeriod';
import { fiscalPeriodsOfYear, toPeriod } from '../../utils/salesPeriod';
import { calcAchievement } from '../../utils/salesMetrics';
import { PeriodAchievementCard } from './PeriodAchievementCard';

interface Props {
  policies: Policy[];
  ownerIds: string[];
  salesTargets: SalesTarget[];
  targetOwnerId: string;      // 個人なら User.id / チームなら Team.id
  targetScope: 'individual' | 'team';
  year: number;
  periodType: PeriodType;
  selectedPeriod: string;
  onSelectPeriod: (period: string) => void;
}

export function AchievementCardRow({
  policies,
  ownerIds,
  salesTargets,
  targetOwnerId,
  targetScope,
  year,
  periodType,
  selectedPeriod,
  onSelectPeriod,
}: Props) {
  const rowRef = useRef<HTMLDivElement>(null);
  const periods = fiscalPeriodsOfYear(year, periodType); // 年度（4月始まり）順
  const currentPeriod = toPeriod(new Date(), periodType);

  // 当期カードへ横方向のみオートスクロール。
  // scrollIntoView は縦方向の祖先スクロール領域（ダッシュボード本体）まで動かし、
  // タブ/期間切替で画面が跳ぶため使わず、レーン自身の scrollLeft だけを動かす。
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const el = row.querySelector<HTMLElement>('[data-current="true"]');
    if (!el) return;
    const rowRect = row.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const left = row.scrollLeft + (elRect.left - rowRect.left) - (row.clientWidth - elRect.width) / 2;
    if (typeof row.scrollTo === 'function') row.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    else row.scrollLeft = Math.max(0, left);
  }, [year, periodType]);

  return (
    <div
      ref={rowRef}
      className="flex gap-2 overflow-x-auto pb-2 snap-x snap-mandatory"
      style={{ scrollbarWidth: 'thin' }}
      aria-label={`${year}年 ${periodType === 'monthly' ? '月次' : periodType === 'quarterly' ? '四半期' : '年間'} 達成カードレーン`}
    >
      {periods.map(p => {
        const target = salesTargets.find(
          t =>
            t.scope === targetScope &&
            t.ownerId === targetOwnerId &&
            t.periodType === periodType &&
            t.period === p,
        );
        const ach = calcAchievement(policies, ownerIds, periodType, p);
        return (
          <div key={p} className="snap-start">
            <PeriodAchievementCard
              period={p}
              periodType={periodType}
              achievement={ach}
              target={target}
              isCurrent={p === currentPeriod}
              isSelected={p === selectedPeriod}
              onClick={() => onSelectPeriod(p)}
            />
          </div>
        );
      })}
    </div>
  );
}
