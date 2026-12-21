// =====================================================
// PeriodAchievementStrip — 達成カード横スクロール列（期間切替対応）
// periodType/period 省略 = 年度の12か月カード。四半期=週 / 月=日。今期（今週・今日）カードへ横オートスクロール。
// =====================================================
import { useEffect, useMemo, useRef } from 'react';
import type { Policy } from '../../types';
import type { PeriodType } from '../../utils/salesPeriod';
import { PeriodAchievementCard } from './PeriodAchievementCard';
import { buildStripCards, STRIP_BADGE, type MonthTargetFn } from '../../features/dashboard/stripCards';

interface Props {
  policies: Policy[];
  ownerIds: string[];
  monthTarget: MonthTargetFn;
  year: number;
  periodType?: PeriodType;
  period?: string;
  testId?: string;
}

const UNIT_LABEL = { month: '月別', week: '週別', day: '日別' } as const;

export function PeriodAchievementStrip({ policies, ownerIds, monthTarget, year, periodType, period, testId = 'achievement-strip' }: Props) {
  const rowRef = useRef<HTMLDivElement>(null);
  const { unit, cards } = useMemo(
    () => buildStripCards({ policies, ownerIds, monthTarget, year, periodType, period }),
    [policies, ownerIds, monthTarget, year, periodType, period],
  );

  // 今期カードへ横方向のみスクロール（scrollIntoView は縦も動くため使わない）
  useEffect(() => {
    const row = rowRef.current;
    const el = row?.querySelector<HTMLElement>('[data-current="true"]');
    if (!row || !el) return;
    const left = row.scrollLeft + (el.getBoundingClientRect().left - row.getBoundingClientRect().left) - (row.clientWidth - el.offsetWidth) / 2;
    if (typeof row.scrollTo === 'function') row.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    else row.scrollLeft = Math.max(0, left);
  }, [year, periodType, period, unit]);

  return (
    <div
      ref={rowRef}
      data-testid={testId}
      data-unit={unit}
      className="flex gap-2 overflow-x-auto pb-2 snap-x snap-mandatory"
      style={{ scrollbarWidth: 'thin' }}
      aria-label={`${UNIT_LABEL[unit]} 達成カードレーン`}
    >
      {cards.map(c => (
        <div key={c.key} className="snap-start" data-testid="strip-card" data-future={c.isFuture ? 'true' : undefined}>
          <PeriodAchievementCard
            period={c.key}
            periodType="monthly"
            label={c.label}
            badge={STRIP_BADGE[unit]}
            achievement={{ policyCount: c.actual.count, premium: c.actual.premium, pendingCount: 0, pendingPremium: 0 }}
            target={c.target && { targetPolicyCount: c.target.count, targetPremium: c.target.premium }}
            isCurrent={c.isCurrent}
            isSelected={false}
            onClick={() => undefined}
          />
        </div>
      ))}
    </div>
  );
}
