// opportunityContractor.ts — 商談一覧で表示する契約者の Person.id（KPT3 S3-3(d)）
// 新規案件画面は契約者を提案商品ごとに持ち、案件本体の contractorPersonId を埋めないため、
// 一覧カードが「—」になっていた。案件本体 → 最初に契約者が入った提案商品の順で引く。

import type { Opportunity } from "../types";
import { contractorDisplayName, insuredDisplayName } from "./proposalPartyName";

/** W10: 一覧用の契約者表示名（世帯外の契約者も拾う）。無ければ "" */
export function opportunityContractorName(
  opp: Pick<Opportunity, "contractorPersonId" | "proposalProducts">,
  persons: ReadonlyArray<{ id: string; name: string }>,
): string {
  // W10b: 提案商品の契約者（Person / 世帯外）を先に引く。案件本体の contractorPersonId は商品に契約者が無い時だけ。
  for (const p of opp.proposalProducts ?? []) {
    const n = contractorDisplayName(p, persons);
    if (n) return n;
  }
  const id = opp.contractorPersonId;
  return id ? persons.find((p) => p.id === id)?.name ?? "" : "";
}

type Persons = ReadonlyArray<{ id: string; name: string }>;

/** W10b: 一覧カード用の要約。表示名は共通関数経由。複数は先頭 + ほかN件。世帯主フォールバックなし。 */
function firstWithMore(names: string[]): string {
  const uniq = Array.from(new Set(names.filter(Boolean)));
  if (uniq.length === 0) return "";
  return uniq.length > 1 ? uniq[0] + " ほか" + (uniq.length - 1) + "件" : uniq[0];
}

export function opportunityPartySummary(
  opp: Pick<Opportunity, "contractorPersonId" | "proposalProducts">,
  persons: Persons,
): { contractor: string; insured: string; product: string } {
  const products = opp.proposalProducts ?? [];
  const contractor =
    firstWithMore(products.map((p) => contractorDisplayName(p, persons))) ||
    opportunityContractorName(opp, persons);
  const insured = firstWithMore(products.map((p) => insuredDisplayName(p, persons)));
  const product = firstWithMore(products.map((p) => (p.productName ?? "").trim()));
  return { contractor, insured, product };
}

export function opportunityContractorId(
  opp: Pick<Opportunity, "contractorPersonId" | "proposalProducts">,
): string | undefined {
  return (
    opp.contractorPersonId ??
    (opp.proposalProducts ?? []).find((p) => p.contractorPersonId && !p.contractorExternal?.name?.trim())?.contractorPersonId
  );
}
