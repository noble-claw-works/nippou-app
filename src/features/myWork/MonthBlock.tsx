// マイワーク: 今月の数字（既存の月カード PeriodAchievementCard を再利用）
import { PeriodAchievementCard } from "../../components/sales/PeriodAchievementCard";
import type { Policy, SalesTarget } from "../../types";
import { calcAchievement } from "../../utils/salesMetrics";
import { MyWorkBlock } from "./MyWorkBlock";

export function MonthBlock({ policies, userId, period, target }: {
  policies: Policy[];
  userId: string;
  period: string;
  target: SalesTarget | undefined;
}) {
  const achievement = calcAchievement(policies, [userId], "monthly", period);
  return (
    <MyWorkBlock id="mw-month" title="📊 今月の数字">
      <div className="flex flex-wrap items-center gap-4">
        <PeriodAchievementCard
          period={period}
          periodType="monthly"
          achievement={achievement}
          target={target}
          badge="今月"
          isCurrent
          isSelected
          onClick={() => undefined}
        />
        <dl className="text-xs text-gray-600">
          <div>確定 {achievement.policyCount}件 ／ ¥{Math.round(achievement.premium).toLocaleString("ja-JP")}</div>
          <div className="mt-1">見込（申込中） {achievement.pendingCount}件 ／ ¥{Math.round(achievement.pendingPremium).toLocaleString("ja-JP")}</div>
        </dl>
      </div>
    </MyWorkBlock>
  );
}
