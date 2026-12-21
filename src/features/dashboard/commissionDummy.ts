// 手数料 目標進捗カード用 デモダミー (決定的・乱数なし)
export type CommissionScope = 'personal' | 'team' | 'company';

export interface CommissionInput {
  /** 目標 (円) */
  target: number;
  /** 確定 (円) */
  confirmed: number;
  /** 合計 見込含む (円) */
  total: number;
}

export interface CommissionSummary extends CommissionInput {
  /** 見込 = 合計 − 確定 */
  forecast: number;
  /** 対目標比 (%) = 合計 ÷ 目標 × 100 */
  achievementRate: number;
  /** 確定ベースの対目標比 (%) */
  confirmedRate: number;
  /** 合計 − 目標 (正=超過 / 負=未達) */
  diff: number;
  /** 目標達成 (合計 >= 目標) */
  achieved: boolean;
}

/** 純関数: 入力3値から表示用サマリを算出 */
export function calcCommissionSummary(input: CommissionInput): CommissionSummary {
  const { target, confirmed, total } = input;
  const rate = (v: number) => (target > 0 ? (v / target) * 100 : 0);
  return {
    ...input,
    forecast: total - confirmed,
    achievementRate: rate(total),
    confirmedRate: rate(confirmed),
    diff: total - target,
    achieved: total >= target,
  };
}

export const COMMISSION_DUMMY: Record<CommissionScope, CommissionInput> = {
  // 主上の表そのまま: 105.25% / 残 935,889 / 見込 296,436
  personal: { target: 17_835_000, confirmed: 18_474_453, total: 18_770_889 },
  // 約5倍・未達 (90.87%)
  team: { target: 103_000_000, confirmed: 90_200_000, total: 93_600_000 },
  // 約20倍・ほぼ達成 (98.02%)
  company: { target: 360_000_000, confirmed: 345_100_000, total: 352_800_000 },
};

export const COMMISSION_SCOPE_LABEL: Record<CommissionScope, string> = {
  personal: '個人',
  team: 'チーム',
  company: '全社',
};
