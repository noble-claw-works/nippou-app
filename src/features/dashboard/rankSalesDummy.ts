// =====================================================
// rankSalesDummy.ts — ランク別・月別売上ダミーデータ（デモ用・決定的）
// 乱数は使わない。個人 → チーム(約5倍) → 全社(チームの約4倍)
// =====================================================
import { FISCAL_MONTH_LABELS } from '../salesPerf/constants';

export type RankSalesScope = 'personal' | 'team' | 'company';

/** 顧客ランク定義（名称変更はここ1か所のみ） */
export const RANKS = [
  { key: 'S', label: 'Sランク', color: '#172554' },
  { key: 'A', label: 'Aランク', color: '#0e7490' },
  { key: 'B', label: 'Bランク', color: '#d97706' },
  { key: 'C', label: 'Cランク', color: '#a8607a' },
] as const;

/** 契約区分（名称・色の定義はここ1か所）。区分に関わらず契約になった案件はここに入り S〜C には入れない。S の上に積む */
export const CONTRACT = { key: 'contract', label: '契約', color: '#7c3aed' } as const;

/** 積み上げ順（下→上）: C → B → A → S → 契約 */
export const STACK_ORDER = [...[...RANKS].reverse(), CONTRACT] as const;
/** 凡例・tooltip 順（上→下）: 契約 → S → A → B → C */
export const DISPLAY_ORDER = [CONTRACT, ...RANKS] as const;

/** 確定が入っている月数（4月〜12月。12月は 1〜20 日の途中確定）。これより後は見込み */
export const CONFIRMED_MONTH_COUNT = 9;
/** 12月（年度index 8）。当月で、確定（1〜20日）＋残りの見込みが同居する */
export const CURRENT_MONTH_INDEX = 8;
/** 12月の確定（個人・円）。他月（個人平均 約 449 万）の約2/3 */
const DEC_CONFIRMED_PERSONAL = 3_000_000;
/** 12月の確定（チーム・円）。他月（平均 約 1,531 万）の約2/3 */
const DEC_CONFIRMED_TEAM = 10_000_000;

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

/** 個人の月次（円）: 4月→3月。確定月は契約、1月以降は見込み（未契約）の基準額。12月は確定＋残り日数の見込み */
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
    if (i === CURRENT_MONTH_INDEX) return scope === 'team' ? DEC_CONFIRMED_TEAM : DEC_CONFIRMED_PERSONAL * SCOPE_MULTIPLIER[scope];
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
    // 12月: 残り日数の見込みとして月基準額の約1/3、他の確定月: 契約予定日超過の未契約
    const uncontracted = isForecastMonthIndex(i)
      ? base * mult
      : i === CURRENT_MONTH_INDEX
        ? Math.round((base * mult) / 3 / STEP) * STEP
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
