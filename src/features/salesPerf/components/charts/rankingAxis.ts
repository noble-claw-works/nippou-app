// ----------------------------------------
// 担当者別進捗ランキングの x 軸（進捗率 %）
// 上限を整数に切り上げ、目盛を整数だけにする。
// 小数の目盛を四捨五入して「3% 3%」と重複したり、
// 目盛位置と表示値がずれて棒の長さを読み違えたりするのを防ぐ。
// ----------------------------------------
export function rankingAxisMax(dataMax: number): number {
  return Math.max(1, Math.ceil(dataMax));
}

export const RANKING_AXIS_DOMAIN: [number, (dataMax: number) => number] = [0, rankingAxisMax];

export function formatRankingTick(v: number): string {
  return `${v}%`;
}
