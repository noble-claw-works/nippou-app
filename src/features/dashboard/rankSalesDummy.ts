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

/** 契約区分（名称・色の定義はここ1か所）。区分に関わらず契約になった案件はここに入り S〜C には入れない。S の上に積む */
export const CONTRACT = { key: 'contract', label: '契約', color: '#374151' } as const;

/** 積み上げ順（下→上）: C → B → A → S → 契約 */
export const STACK_ORDER = [...[...RANKS].reverse(), CONTRACT] as const;
/** 凡例・tooltip 順（上→下）: 契約 → S → A → B → C */
export const DISPLAY_ORDER = [CONTRACT, ...RANKS] as const;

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
  /** 契約（確定月は月次確定売上と同値。12〜3月は 0） */
  contract: number;
  /** 未契約計（S+A+B+C） */
  uncontracted: number;
  /** 月合計 = 契約 + 未契約計 */
  total: number;
}

/** 個人の月次（円）: 4月→3月。確定月は契約、12月以降は見込み（未契約）の基準額 */
const PERSONAL_TOTALS = [
  3_200_000, 3_600_000, 4_100_000, 4_800_000, 3_900_000, 5_200_000,
  5_600_000, 4_500_000, 5_900_000, 2_400_000, 3_000_000, 5_400_000,
];

/** チームの月次確定（円）: 序盤は先行 → 9月に一度ペース割れ → 11月に回復 */
const TEAM_CONFIRMED = [
  17_000_000, 18_000_000, 16_000_000, 15_000_000, 11_000_000, 12_000_000,
  17_000_000, 16_500_000,
];

const SCOPE_MULTIPLIER: Record<RankSalesScope, number> = {
  personal: 1,
  team: 5,
  company: 20,
};

/** 月次確定売上（円・12要素）。「契約」と「売上 目標達成ペース」の唯一の出どころ。未確定月は 0 */
export function getConfirmedMonthly(scope: RankSalesScope): number[] {
  return Array.from({ length: 12 }, (_, i) => {
    if (isForecastMonthIndex(i)) return 0;
    return scope === 'team' ? TEAM_CONFIRMED[i] : PERSONAL_TOTALS[i] * SCOPE_MULTIPLIER[scope];
  });
}

/** 確定月に残る「契約予定日を過ぎたが未契約」の割合（契約の約15%・決定的） */
const OVERDUE_RATIO = 0.15;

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
  const confirmed = getConfirmedMonthly(scope);
  return PERSONAL_TOTALS.map((base, i) => {
    const contract = confirmed[i];
    const uncontracted = isForecastMonthIndex(i)
      ? base * mult
      : Math.round((contract * OVERDUE_RATIO) / STEP) * STEP;
    const [s, a, b] = shares(i);
    const S = Math.round((uncontracted * s) / STEP) * STEP;
    const A = Math.round((uncontracted * a) / STEP) * STEP;
    const B = Math.round((uncontracted * b) / STEP) * STEP;
    const C = uncontracted - S - A - B;
    return { month: FISCAL_MONTH_LABELS[i + 1], S, A, B, C, contract, uncontracted, total: contract + uncontracted };
  });
}

export const RANK_SALES_TITLES: Record<RankSalesScope, string> = {
  personal: 'ランク別 月次売上（個人）',
  team: 'ランク別 月次売上（チーム）',
  company: 'ランク別 月次売上（全社）',
};

export const X_AXIS_INTERVAL = 0; // 全 12 か月のラベルを出す（間引かない）
export const formatMonthTick = (v: string, narrow: boolean) => (narrow ? String(v).replace('月', '') : v);
