// =====================================================
// seedScopeMap.ts — seed 目標の scopeId を本体 ID 名前空間へ写像
// seed(contracts-targets.ts)は sp_u1.. / sp_g1.. を使うが、
// masters・契約は本体 ID (u1..u6 / t1,t2) を使う。表示側(派生)で写像する。
// 対応が無い ID (sp_u7=本体に不在, sp_gm=対応チームなし) は元のまま残す。
// =====================================================
import type { SalesTargetRow } from "../types";

const SEED_SCOPE_ID_MAP: Record<string, string> = {
  sp_u1: "u1",
  sp_u2: "u2",
  sp_u3: "u3",
  sp_u4: "u4",
  sp_u5: "u5",
  sp_u6: "u6",
  sp_g1: "t1",
  sp_g2: "t2",
};

export function mapSeedTargetScopes(rows: SalesTargetRow[]): SalesTargetRow[] {
  return rows.map((r) => {
    const mapped = SEED_SCOPE_ID_MAP[r.scopeId];
    return mapped ? { ...r, scopeId: mapped } : r;
  });
}
