// =====================================================
// salesActivityDummy.ts — 営業活動指標（商談数・LP数・件数・ステージ別進捗・平均単価・成約率）のデモダミー
// 決定的・乱数なし。年間のステージ別件数を、確定手数料の月次比（getCommissionMonthly）で月へ按分する。
// - 件数 = 成立（issued）件数。平均単価 = 期間の確定手数料 ÷ 件数（→ 件数×平均単価 ≒ 確定手数料）
// - LP数 = ライフプラン提案数（案件ステージ lifeplan「LP提案」に到達した件数。salesPerf の LP数と同義）
// - 個人 ⊂ チーム ⊂ 全社。1〜3月は実績0（確定なし）、12月は 1〜20 日分
// =====================================================
import type { PeriodType } from '../../utils/salesPeriod';
import { getCommissionInput, getCommissionMonthly } from './commissionPeriod';
import type { CommissionInput, CommissionScope } from './commissionDummy';
import { allocate, fiscalIdx, parseRange } from './periodSplit';
import { CLOSED_MONTHS } from './salesPaceDummy';

/** ファネルの段（既存の案件ステージ OpportunityStage のうち流れに乗る 6 段。先頭=商談、末尾=成立=件数） */
export const ACTIVITY_STAGES = [
  { key: 'first_consult', label: '商談', color: '#1d4ed8' },
  { key: 'lifeplan', label: 'LP提案', color: '#4338ca' },
  { key: 'proposed', label: '提案', color: '#6d28d9' },
  { key: 'contract_pending', label: '契約予定', color: '#7e22ce' },
  { key: 'contract', label: '契約', color: '#a21caf' },
  { key: 'issued', label: '成立', color: '#15803d' },
] as const;
export type ActivityStageKey = (typeof ACTIVITY_STAGES)[number]['key'];

/** 年間（FY2026 の実績月まで）のステージ別件数。商談 → … → 成立 の順に単調減少 */
export const ACTIVITY_ANNUAL: Record<CommissionScope, number[]> = {
  personal: [290, 214, 160, 126, 114, 108],
  team: [1380, 1010, 760, 590, 540, 520],
  company: [5200, 3830, 2900, 2260, 2060, 1980],
};

export interface StageRow {
  key: ActivityStageKey;
  label: string;
  color: string;
  count: number;
  /** 商談に対する割合 (%)。商談0なら null */
  ofFirst: number | null;
  /** 次のステージへ進んだ割合 (%) = 次ステージ件数 ÷ この件数。最終段・分母0は null */
  toNext: number | null;
}

export interface SalesActivity {
  stages: StageRow[];
  meetings: number;
  lifeplans: number;
  /** 件数（成約=成立） */
  deals: number;
  /** 成約率 (%) = 件数 ÷ 商談数。商談0は null */
  closeRate: number | null;
  /** 確定手数料（円） */
  confirmed: number;
  /** 平均単価（円）= 確定手数料 ÷ 件数。件数0は null */
  avgUnit: number | null;
}

/** 純関数: ステージ別件数から表示用の率を算出 */
export function buildStageRows(counts: number[]): StageRow[] {
  return ACTIVITY_STAGES.map((s, i) => ({
    key: s.key, label: s.label, color: s.color, count: counts[i],
    ofFirst: counts[0] > 0 ? (counts[i] / counts[0]) * 100 : null,
    toNext: i < counts.length - 1 && counts[i] > 0 ? (counts[i + 1] / counts[i]) * 100 : null,
  }));
}

/** 純関数: 件数と確定手数料から指標を組み立てる */
export function calcSalesActivity(counts: number[], confirmed: number): SalesActivity {
  const meetings = counts[0];
  const deals = counts[counts.length - 1];
  return {
    stages: buildStageRows(counts), meetings, lifeplans: counts[1], deals,
    closeRate: meetings > 0 ? (deals / meetings) * 100 : null,
    confirmed,
    avgUnit: deals > 0 ? Math.round(confirmed / deals) : null,
  };
}

/** 期間内のステージ別件数（月→期間の合算。各段は前の段を超えない） */
function periodCounts(scope: CommissionScope, type: PeriodType, period: string): number[] {
  const weights = getCommissionMonthly(scope).slice(0, CLOSED_MONTHS).map(m => m.confirmed);
  const perStage = ACTIVITY_ANNUAL[scope].map(n => allocate(n, weights));
  let idx = Array.from({ length: CLOSED_MONTHS }, (_, i) => i);
  if (type !== 'annual') {
    const { y, m, months } = parseRange(type, period);
    idx = [];
    for (let k = 0; k < months; k++) {
      const mm = m + k;
      if ((mm >= 4 ? y : y - 1) === 2026 && fiscalIdx(mm) < CLOSED_MONTHS) idx.push(fiscalIdx(mm));
    }
  }
  const out = perStage.map(a => idx.reduce((s, i) => s + a[i], 0));
  return out.map((v, i) => (i === 0 ? v : Math.min(v, out[i - 1])));
}

/**
 * 期間 → 営業活動指標。input（メンバー／チーム別の手数料）を渡すと、scope の件数を
 * 確定手数料の比で縮尺し、平均単価は input の確定 ÷ 件数で出す。
 */
export function getSalesActivity(scope: CommissionScope, type: PeriodType = 'annual', period = '', input?: CommissionInput): SalesActivity {
  const base = getCommissionInput(scope, type, period);
  let counts = periodCounts(scope, type, period);
  if (input && base.confirmed > 0) {
    const r = input.confirmed / base.confirmed;
    counts = counts.map(c => Math.round(c * r));
    counts = counts.map((v, i) => (i === 0 ? v : Math.min(v, counts[i - 1])));
  }
  return calcSalesActivity(counts, (input ?? base).confirmed);
}
