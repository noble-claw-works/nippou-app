// =====================================================
// proposalContractor.ts — D4: 提案商品の契約者欠落を読み込み時に補完（冪等）
// 既定値チェーン（G6）: 案件の契約者 → 世帯員の isContractor 先頭 → 世帯の世帯主 → 世帯の最初の構成員。
// 補完できない（世帯も構成員も不明）ものはそのまま。既に設定済みのものは触らない。
// =====================================================
import type { Customer, Opportunity, Person } from "../../types";

type PersonLite = Pick<Person, "id" | "householdId"> & { isContractor?: boolean };

/** G6: 契約者の既定値。案件 → isContractor 先頭 → 世帯主 → 最初の世帯員 */
export function defaultContractorId(
  opp: Pick<Opportunity, "householdId" | "contractorPersonId">,
  customers: Pick<Customer, "id" | "headPersonId">[],
  persons: PersonLite[],
): string | undefined {
  if (opp.contractorPersonId) return opp.contractorPersonId;
  const members = persons.filter((p) => p.householdId === opp.householdId);
  const flagged = members.find((p) => p.isContractor === true)?.id;
  if (flagged) return flagged;
  const head = customers.find((c) => c.id === opp.householdId)?.headPersonId;
  return head ?? members[0]?.id;
}

export function backfillProposalContractors(
  opps: Opportunity[],
  customers: Pick<Customer, "id" | "headPersonId">[],
  persons: PersonLite[],
): Opportunity[] {
  let changed = false;
  const out = opps.map((o) => {
    const products = o.proposalProducts;
    if (!products || !products.some((p) => !p.contractorPersonId && !p.contractorExternal)) return o;
    const fallback = defaultContractorId(o, customers, persons);
    if (!fallback) return o;
    changed = true;
    return {
      ...o,
      proposalProducts: products.map((p) =>
        p.contractorPersonId || p.contractorExternal ? p : { ...p, contractorPersonId: fallback },
      ),
    };
  });
  return changed ? out : opps;
}
