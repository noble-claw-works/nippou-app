// householdPlaceholder.ts — 仮世帯主の判定と世帯名の自動補完（テスター第3回 G5）
// 旧仕様では世帯名がそのまま世帯主氏名になっていた。そのデータを「仮世帯主」として検出し、改名を促す。

import type { Person } from "../types/household";

/** 世帯名（姓+「家」）を氏名から作る。空白区切りがあれば姓、無ければ氏名全体＋「家」 */
export function suggestHouseholdName(headName: string): string {
  const t = headName.trim();
  if (!t) return "";
  const parts = t.split(/[\s\u3000]+/).filter(Boolean);
  const family = parts.length >= 2 ? parts[0] : t;
  return family.endsWith("家") ? family : family + "家";
}

/**
 * 仮世帯主か: relation=head・氏名が世帯名と同じ・生年月日もカナも未設定・画面で氏名確認していない。
 */
export function isPlaceholderHead(
  person: Pick<Person, "relation" | "name" | "birthDate" | "kana" | "nameConfirmed">,
  household: { name: string },
): boolean {
  return (
    person.relation === "head" &&
    !person.nameConfirmed &&
    person.name.trim() === household.name.trim() &&
    !person.birthDate &&
    !person.kana
  );
}

/**
 * 案内を出すべき仮世帯主を返す。仮世帯主以外の世帯主が既にいれば案内は不要（undefined）。
 */
export function findPlaceholderHead<
  P extends Pick<Person, "relation" | "name" | "birthDate" | "kana" | "nameConfirmed">,
>(persons: P[], household: { name: string }): P | undefined {
  const placeholder = persons.find((p) => isPlaceholderHead(p, household));
  if (!placeholder) return undefined;
  const otherHead = persons.some((p) => p !== placeholder && p.relation === "head");
  return otherHead ? undefined : placeholder;
}
