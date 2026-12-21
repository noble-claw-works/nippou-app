// rankMatrixData.ts — マトリックス表の行定義・表示ヘルパ
import { DISPLAY_ORDER, type RankSalesMonth } from './rankSalesDummy';
import type { Granularity } from './periodSplit';

/** マトリックスの行（契約・S〜D）。D はデータに無いので常に 0 */
export const MATRIX_ROWS = [
  ...DISPLAY_ORDER,
  { key: 'D', label: 'Dランク', color: '#8a8a8a' },
] as ReadonlyArray<{ key: string; label: string; color: string }>;

export const COL_UNIT: Record<Granularity, string> = { month: '月', week: '週', day: '日' };
export const TOTAL_LABEL: Record<Granularity, string> = { month: '年度合計', week: '期間合計', day: '月合計' };

export const cellValue = (row: RankSalesMonth, key: string): number =>
  key === 'D' ? 0 : (row as unknown as Record<string, number>)[key] ?? 0;

/** 万円表示（整数・桁区切り） */
export const manYen = (v: number): string => Math.round(v / 10_000).toLocaleString('ja-JP');

