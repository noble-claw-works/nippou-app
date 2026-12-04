// opportunityContractor.ts — 商談一覧で表示する契約者の Person.id（KPT3 S3-3(d)）
// 新規案件画面は契約者を提案商品ごとに持ち、案件本体の contractorPersonId を埋めないため、
// 一覧カードが「—」になっていた。案件本体 → 最初に契約者が入った提案商品の順で引く。

import type { Opportunity } from "../types";
import { externalPartyLabel } from "./proposalPartyName";

/** W10: 一覧用の契約者表示名（世帯外の契約者も拾う）。無ければ "" */
export function opportunityContractorName(
  opp: Pick<Opportunity, "contractorPersonId" | "proposalProducts">,
  persons: ReadonlyArray<{ id: string; name: string }>,
): string {
  const id = opportunityContractorId(opp);
  const hit = id ? persons.find((p) => p.id === id)?.name : undefined;
  if (hit) return hit;
  const ext = (opp.proposalProducts ?? []).find((p) => p.contractorExternal?.name?.trim())?.contractorExternal;
  return externalPartyLabel(ext);
}

export function opportunityContractorId(
  opp: Pick<Opportunity, "contractorPersonId" | "proposalProducts">,
): string | undefined {
  return (
    opp.contractorPersonId ??
    (opp.proposalProducts ?? []).find((p) => p.contractorPersonId)?.contractorPersonId
  );
}
