// useSameNameGuard.tsx — W6b 裁定⑤: 新規世帯の保存前に同名世帯を確認する共通フック（全作成経路で共用）
// guard(input, proceed): 同名（findSameNameHouseholds の既存規則）がなければ即 proceed、あれば確認を出す。
import { useState } from "react";
import { useAppStore } from "../../store";
import {
  findSameNameHouseholds,
  type SameNameHousehold,
} from "../../utils/sameNameHousehold";
import { SameNameConfirmDialog } from "./SameNameConfirmDialog";

export function useSameNameGuard(onOpenExisting: (householdId: string) => void) {
  const customers = useAppStore((s) => s.customers);
  const persons = useAppStore((s) => s.persons);
  const [pending, setPending] = useState<{
    hits: SameNameHousehold[];
    proceed: () => void;
  } | null>(null);

  const guard = (input: { name: string; headName: string }, proceed: () => void) => {
    const hits = findSameNameHouseholds(customers, persons, input);
    if (hits.length === 0) proceed();
    else setPending({ hits, proceed });
  };

  const dialog = pending ? (
    <SameNameConfirmDialog
      hits={pending.hits}
      onOpen={(id) => {
        setPending(null);
        onOpenExisting(id);
      }}
      onCreateAnyway={() => {
        const { proceed } = pending;
        setPending(null);
        proceed();
      }}
      onBack={() => setPending(null)}
    />
  ) : null;

  return { guard, dialog };
}
