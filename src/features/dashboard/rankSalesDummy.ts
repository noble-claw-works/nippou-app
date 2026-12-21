// =====================================================
// rankSalesDummy.ts — ランク別・月別売上ダミーデータ（デモ用・決定的）
// 乱数は使わない。個人 → チーム(約5倍) → 全社(チームの約4倍)
// =====================================================
import { FISCAL_MONTH_LABELS } from '../salesPerf/constants';

export type RankSalesScope = 'personal' | 'team' | 'company';

/** 顧客ランク定義（名称変更はここ1か所のみ） */
export const RANKS = [
  { key: 'S', label: 'Sランク', color: '#2563eb' },
  { key: 'A', label: 'Aランク', color: '#16a34a' },
  { key: 'B', label: 'Bランク', color: '#b45309' },
  { key: 'C', label: 'Cランク', color: '#dc2626' },
] as const;

/** 確定済みの最終月（当日 2026-12 時点で 11 月まで確定）。これより後は見込み */
export const CONFIRMED_MONTH_COUNT = 8; // 4月〜11月

export const isForecastMonthIndex = (i: number) => i >= CONFIRMED_MONTH_COUNT;

export type RankKey = (typeof RANKS)[number]['key'];

export interface RankSalesMonth {
  /** 年度順の月ラベル（4月〜3月） */
  month: string;
  S: number;
  A: number;
  B: number;
  C: number;
  total: number;
}

/** 個人の月次合計（円）: 4月→3月。200〜600万円 */
const PERSONAL_TOTALS = [
  3_200_000, 3_600_000, 4_100_000, 4_800_000, 3_900_000, 5_200_000,
  5_600_000, 4_500_000, 5_900_000, 2_400_000, 3_000_000, 5_400_000,
];

const SCOPE_MULTIPLIER: Record<RankSalesScope, number> = {
  personal: 1,
  team: 5,
  company: 20,
};

const STEP = 10_000;

/** 月ごとにわずかに揺れるランク構成比（S, A, B。C は残り） */
function shares(i: number): [number, number, number] {
  const s = 0.16 + 0.03 * Math.sin(i * 0.9);
  const a = 0.30 + 0.03 * Math.cos(i * 0.7);
  const b = 0.32 + 0.02 * Math.sin(i * 1.3 + 1);
  return [s, a, b];
}

export function getRankSalesData(scope: RankSalesScope): RankSalesMonth[] {
  const mult = SCOPE_MULTIPLIER[scope];
  return PERSONAL_TOTALS.map((base, i) => {
    const total = base * mult;
    const [s, a, b] = shares(i);
    const S = Math.round((total * s) / STEP) * STEP;
    const A = Math.round((total * a) / STEP) * STEP;
    const B = Math.round((total * b) / STEP) * STEP;
    const C = total - S - A - B;
    return { month: FISCAL_MONTH_LABELS[i + 1], S, A, B, C, total };
  });
}

export const RANK_SALES_TITLES: Record<RankSalesScope, string> = {
  personal: 'ランク別 月次売上（個人）',
  team: 'ランク別 月次売上（チーム）',
  company: 'ランク別 月次売上（全社）',
};
