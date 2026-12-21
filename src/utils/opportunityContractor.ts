// opportunityContractor.ts — 商談一覧で表示する契約者の Person.id（KPT3 S3-3(d)）
// 新規案件画面は契約者を提案商品ごとに持ち、案件本体の contractorPersonId を埋めないため、
// 一覧カードが「—」になっていた。案件本体 → 最初に契約者が入った提案商品の順で引く。

import type { Opportunity } from "../types";
import type { Policy } from "../types";
import {
  contractorDisplayName,
  insuredDisplayName,
  externalPartyLabel,
  policyInsuredDisplayName,
} from "./proposalPartyName";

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

/** 商品名は省略せず全件（重複除外）。 */
function allNames(names: string[]): string[] {
  return Array.from(new Set(names.filter(Boolean)));
}

export function opportunityPartySummary(
  opp: Pick<Opportunity, "contractorPersonId" | "proposalProducts">,
  persons: Persons,
): { contractor: string; insured: string; product: string; productNames: string[] } {
  const products = opp.proposalProducts ?? [];
  const contractor =
    firstWithMore(products.map((p) => contractorDisplayName(p, persons))) ||
    opportunityContractorName(opp, persons);
  const insured = firstWithMore(products.map((p) => insuredDisplayName(p, persons)));
  const productNames = allNames(products.map((p) => (p.productName ?? "").trim()));
  return { contractor, insured, product: productNames.join("、"), productNames };
}

export function opportunityContractorId(
  opp: Pick<Opportunity, "contractorPersonId" | "proposalProducts">,
): string | undefined {
  return (
    opp.contractorPersonId ??
    (opp.proposalProducts ?? []).find((p) => p.contractorPersonId && !p.contractorExternal?.name?.trim())?.contractorPersonId
  );
}

/**
 * 成立(issued/won)案件で proposalProducts が空のときのフォールバック。
 * sourceOpportunityId / reflectionSource.opportunityId で紐づく契約から契約者・被保険者・商品を出す。
 * 世帯外は「氏名（世帯外・関係）」。提案商品がある場合は従来の opportunityPartySummary を使う。
 */
export function opportunityPartySummaryWithPolicies(
  opp: Pick<Opportunity, "id" | "stage" | "contractorPersonId" | "proposalProducts"> & { status?: string },
  persons: Persons,
  policies: ReadonlyArray<Policy> = [],
): { contractor: string; insured: string; product: string; productNames: string[] } {
  const base = opportunityPartySummary(opp, persons);
  const isWon = opp.stage === "issued" || opp.status === "won";
  if ((opp.proposalProducts ?? []).length > 0 || !isWon) return base;
  const linked = policies.filter(
    (p) => p.sourceOpportunityId === opp.id || p.reflectionSource?.opportunityId === opp.id,
  );
  if (linked.length === 0) return base;
  const contractor = firstWithMore(
    linked.map((p) => externalPartyLabel(p.contractorExternal) || persons.find((x) => x.id === p.contractorPersonId)?.name || ""),
  );
  const insured = firstWithMore(linked.map((p) => policyInsuredDisplayName(p, persons)));
  const productNames = allNames(linked.map((p) => (p.productName ?? "").trim()));
  return {
    contractor: contractor || base.contractor,
    insured: insured || base.insured,
    product: productNames.join("、") || base.product,
    productNames: productNames.length ? productNames : base.productNames,
  };
}
