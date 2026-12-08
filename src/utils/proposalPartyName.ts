// proposalPartyName.ts — 提案商品・契約の契約者/被保険者の表示名を引く共通関数（W10）
// 世帯外の人（Person に登録しない）は External（氏名+関係）で持つ。表示は「{氏名}（世帯外）」「{氏名}（世帯外・{関係}）」。

export interface ExternalParty {
  name: string;
  relation?: string;
}

/** 世帯外の人の表示名 */
export function externalPartyLabel(ext: ExternalParty | undefined | null): string {
  const name = ext?.name?.trim();
  if (!name) return "";
  const rel = ext?.relation?.trim();
  return rel ? `${name}（世帯外・${rel}）` : `${name}（世帯外）`;
}

/** 有効な世帯外指定か（氏名が入っているもの） */
export function hasExternalParty(ext: ExternalParty | undefined | null): boolean {
  return !!ext?.name?.trim();
}

/**
 * personId か External から表示名を引く。解決できなければ ""。
 * W10c(R1): 世帯外(External, 氏名あり)を常に優先する。入力欄(ProposalProductFormFields)と契約発行(policySlice)は
 * External があれば世帯外として扱うため、旧データで personId(世帯主の補完)が残っていても表示を揃える。
 */
export function resolvePartyName(
  personId: string | undefined,
  external: ExternalParty | undefined | null,
  persons: ReadonlyArray<{ id: string; name: string }>,
): string {
  const ext = externalPartyLabel(external);
  if (ext) return ext;
  if (personId) {
    const hit = persons.find((p) => p.id === personId)?.name;
    if (hit) return hit;
  }
  return externalPartyLabel(external);
}

export function contractorDisplayName(
  x: { contractorPersonId?: string; contractorExternal?: ExternalParty },
  persons: ReadonlyArray<{ id: string; name: string }>,
): string {
  return resolvePartyName(x.contractorPersonId, x.contractorExternal, persons);
}

export function insuredDisplayName(
  x: { insuredPersonId?: string; insuredExternal?: ExternalParty },
  persons: ReadonlyArray<{ id: string; name: string }>,
): string {
  return resolvePartyName(x.insuredPersonId, x.insuredExternal, persons);
}

/** W10b: 契約(Policy)の被保険者表示。insuredPersonIds（複数）+ 世帯外 insuredExternal。未設定は "" */
export function policyInsuredDisplayName(
  x: { insuredPersonIds?: string[]; insuredExternal?: ExternalParty },
  persons: ReadonlyArray<{ id: string; name: string }>,
): string {
  const names = (x.insuredPersonIds ?? [])
    .map((id) => persons.find((p) => p.id === id)?.name ?? "")
    .filter(Boolean);
  const ext = externalPartyLabel(x.insuredExternal);
  if (ext) names.push(ext);
  return names.join("、");
}
