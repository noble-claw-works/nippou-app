// householdContractors — 世帯内で「契約者」に指定されている人のID集合（G6 契約者バッジ用・純関数）
import type { Opportunity } from "../types";

export function collectContractorIds(opportunities: Opportunity[], householdId: string): Set<string> {
  const ids = new Set<string>();
  for (const o of opportunities) {
    if (o.householdId !== householdId) continue;
    if (o.contractorPersonId) ids.add(o.contractorPersonId);
    for (const p of o.proposalProducts) if (p.contractorPersonId) ids.add(p.contractorPersonId);
  }
  return ids;
}
