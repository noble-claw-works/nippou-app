// opportunityContractor.ts — 商談一覧で表示する契約者の Person.id（KPT3 S3-3(d)）
// 新規案件画面は契約者を提案商品ごとに持ち、案件本体の contractorPersonId を埋めないため、
// 一覧カードが「—」になっていた。案件本体 → 最初に契約者が入った提案商品の順で引く。

import type { Opportunity } from "../types";

export function opportunityContractorId(
  opp: Pick<Opportunity, "contractorPersonId" | "proposalProducts">,
): string | undefined {
  return (
    opp.contractorPersonId ??
    (opp.proposalProducts ?? []).find((p) => p.contractorPersonId)?.contractorPersonId
  );
}
