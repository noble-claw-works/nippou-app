// =====================================================
// sameNameHousehold.ts — 新規世帯登録時の「同じ名前の世帯があります」候補（ゲートA 項目9・伝票004）
//  世帯名 または 世帯主氏名 が既存と一致（空白無視）したら候補を返す。作成は止めない。
// =====================================================
import type { Customer } from "../types";
import type { Person } from "../types/household";

export interface SameNameHousehold {
  household: Pick<Customer, "id" | "name" | "createdAt">;
  headName?: string;
  matchedBy: "name" | "head";
}

const norm = (s: string | undefined) => (s ?? "").replace(/[\s\u3000]+/g, "");

export function findSameNameHouseholds(
  customers: Pick<Customer, "id" | "name" | "createdAt">[],
  persons: Pick<Person, "householdId" | "name" | "relation">[],
  input: { name: string; headName: string },
): SameNameHousehold[] {
  const name = norm(input.name);
  const head = norm(input.headName);
  if (!name && !head) return [];
  const heads = new Map<string, string>();
  for (const p of persons)
    if (p.relation === "head" && !heads.has(p.householdId))
      heads.set(p.householdId, p.name);
  const out: SameNameHousehold[] = [];
  for (const c of customers) {
    const headName = heads.get(c.id);
    if (name && norm(c.name) === name)
      out.push({ household: c, headName, matchedBy: "name" });
    else if (head && headName && norm(headName) === head)
      out.push({ household: c, headName, matchedBy: "head" });
  }
  return out;
}
