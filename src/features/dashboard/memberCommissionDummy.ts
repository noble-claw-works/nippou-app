// =====================================================
// memberCommissionDummy.ts — メンバー別・チーム別 手数料 目標進捗のデモダミー（決定的・乱数なし）
// 合計の整合: メンバー合計 = チーム値、チーム合計 = 全社値（COMMISSION_DUMMY）。
// u1 = personal、t1 = team の値と一致。月次は上位（全社→チーム→メンバー）から最大剰余法で按分し、月ごとにも合計が一致する。
// =====================================================
import type { PeriodType } from '../../utils/salesPeriod';
import { COMMISSION_DUMMY, type CommissionInput } from './commissionDummy';
import { getCommissionMonthly } from './commissionPeriod';
import { allocate, fiscalIdx, parseRange } from './periodSplit';

type Month = { confirmed: number; forecast: number };

/** ダミーの年間値 (目標・確定・合計見込有)。メンバーはチームごとに並べる */
export const TEAM_DUMMY_ORDER = ['t1', 't2', 't3'] as const;
export const MEMBER_DUMMY: Record<string, { teamId: string; input: CommissionInput }> = {
  u1: { teamId: 't1', input: COMMISSION_DUMMY.personal },
  u3: { teamId: 't1', input: { target: 38_000_000, confirmed: 33_000_000, total: 34_100_000 } },
  u4: { teamId: 't1', input: { target: 47_165_000, confirmed: 44_500_485, total: 46_504_049 } },
  u2: { teamId: 't2', input: { target: 40_000_000, confirmed: 53_600_000, total: 55_000_000 } },
  u7: { teamId: 't2', input: { target: 44_000_000, confirmed: 48_000_000, total: 49_000_000 } },
  u8: { teamId: 't2', input: { target: 41_000_000, confirmed: 39_400_000, total: 39_700_000 } },
  u9: { teamId: 't3', input: { target: 46_000_000, confirmed: 59_300_000, total: 60_000_000 } },
  u10: { teamId: 't3', input: { target: 44_000_000, confirmed: 40_400_000, total: 41_000_000 } },
  u11: { teamId: 't3', input: { target: 42_000_000, confirmed: 36_502_000, total: 36_802_000 } },
};
const sum = (ids: string[]): CommissionInput => ids.reduce(
  (a, id) => ({ target: a.target + MEMBER_DUMMY[id].input.target, confirmed: a.confirmed + MEMBER_DUMMY[id].input.confirmed, total: a.total + MEMBER_DUMMY[id].input.total }),
  { target: 0, confirmed: 0, total: 0 },
);
export const memberIdsOfTeam = (teamId: string) => Object.keys(MEMBER_DUMMY).filter(id => MEMBER_DUMMY[id].teamId === teamId);
export const TEAM_DUMMY: Record<string, CommissionInput> = {
  t1: COMMISSION_DUMMY.team,
  t2: { target: 125_000_000, confirmed: 141_000_000, total: 143_700_000 },
  t3: { target: 132_000_000, confirmed: 136_202_000, total: 137_802_000 },
};
export const teamDummySumOfMembers = (teamId: string) => sum(memberIdsOfTeam(teamId));

/** 親の月次を子の年間値の比で按分（確定・見込を別々に。月ごとに合計が一致） */
function split(parent: Month[], weightsC: number[], weightsF: number[]): Month[][] {
  const out: Month[][] = weightsC.map(() => []);
  parent.forEach(p => {
    const c = p.confirmed > 0 ? allocate(p.confirmed, weightsC) : weightsC.map(() => 0);
    const f = p.forecast > 0 ? allocate(p.forecast, weightsF) : weightsF.map(() => 0);
    out.forEach((o, k) => o.push({ confirmed: c[k], forecast: f[k] }));
  });
  return out;
}
const fc = (i: CommissionInput) => i.total - i.confirmed;
const subtract = (a: Month[], b: Month[]): Month[] => a.map((m, i) => ({ confirmed: m.confirmed - b[i].confirmed, forecast: m.forecast - b[i].forecast }));

/** チームの月次 (t1=team スコープそのもの / t2,t3 = 全社−t1 を年間値の比で按分) */
function teamMonthly(): Record<string, Month[]> {
  const rest = subtract(getCommissionMonthly('company'), getCommissionMonthly('team'));
  const [m2, m3] = split(rest, [TEAM_DUMMY.t2.confirmed, TEAM_DUMMY.t3.confirmed], [fc(TEAM_DUMMY.t2), fc(TEAM_DUMMY.t3)]);
  return { t1: getCommissionMonthly('team'), t2: m2, t3: m3 };
}
/** メンバーの月次 (u1=personal そのもの。残りはチーム月次から按分) */
function memberMonthly(): Record<string, Month[]> {
  const teams = teamMonthly();
  const out: Record<string, Month[]> = {};
  for (const t of TEAM_DUMMY_ORDER) {
    let ids = memberIdsOfTeam(t);
    let pool = teams[t];
    if (t === 't1') { out.u1 = getCommissionMonthly('personal'); pool = subtract(pool, out.u1); ids = ids.filter(i => i !== 'u1'); }
    const parts = split(pool, ids.map(i => MEMBER_DUMMY[i].input.confirmed), ids.map(i => fc(MEMBER_DUMMY[i].input)));
    ids.forEach((id, k) => { out[id] = parts[k]; });
  }
  return out;
}

function toInput(monthly: Month[], annual: CommissionInput, type: PeriodType, period: string): CommissionInput {
  if (type === 'annual') return annual;
  const { y, m, months } = parseRange(type, period);
  let confirmed = 0; let forecast = 0;
  for (let k = 0; k < months; k++) {
    const mm = m + k;
    if ((mm >= 4 ? y : y - 1) !== 2026) continue;
    confirmed += monthly[fiscalIdx(mm)].confirmed; forecast += monthly[fiscalIdx(mm)].forecast;
  }
  const target = Math.round(annual.target / (type === 'monthly' ? 12 : 4));
  return { target, confirmed, total: confirmed + forecast };
}

/** メンバーの期間別入力。未登録の id は null */
export function getMemberCommissionInput(userId: string, type: PeriodType = 'annual', period = ''): CommissionInput | null {
  const d = MEMBER_DUMMY[userId];
  return d ? toInput(memberMonthly()[userId], d.input, type, period) : null;
}
/** チームの期間別入力。未登録の id は null */
export function getTeamCommissionInput(teamId: string, type: PeriodType = 'annual', period = ''): CommissionInput | null {
  const d = TEAM_DUMMY[teamId];
  return d ? toInput(teamMonthly()[teamId], d, type, period) : null;
}
/** 達成率 (%) = 合計(見込有) ÷ 目標 */
export const progressRate = (i: CommissionInput) => (i.target > 0 ? (i.total / i.target) * 100 : 0);
