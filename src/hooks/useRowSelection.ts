// =====================================================
// useRowSelection — 行チェック選択の状態管理（表示中の行 id のみ有効）
//
// visibleIds（絞り込み後に表示中の id）に含まれない選択は無視する。
// 全選択は visibleIds 全件が対象。
// =====================================================
import { useCallback, useMemo, useState } from "react";

export function useRowSelection(visibleIds: string[]) {
  const [raw, setRaw] = useState<ReadonlySet<string>>(new Set());

  // 表示中の行に限定した選択 id（順序は表示順）
  const selectedIds = useMemo(
    () => visibleIds.filter((id) => raw.has(id)),
    [visibleIds, raw],
  );
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const allSelected = visibleIds.length > 0 && selectedIds.length === visibleIds.length;
  const someSelected = selectedIds.length > 0 && !allSelected;

  const toggle = useCallback((id: string) => {
    setRaw((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    setRaw(allSelected ? new Set() : new Set(visibleIds));
  }, [allSelected, visibleIds]);

  const clear = useCallback(() => setRaw(new Set()), []);

  return { selectedIds, selectedSet, allSelected, someSelected, toggle, toggleAll, clear };
}
