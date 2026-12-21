// =====================================================
// RenewalListSelectCells — ペアMTGモードの行選択チェック列（ヘッダ全選択 / 行チェック）
//
// クリックは stopPropagation（行遷移などの副作用を防ぐ）。
// =====================================================
import { useEffect, useRef } from "react";

export function RenewalListSelectAllTh({
  allSelected,
  someSelected,
  onToggleAll,
}: {
  allSelected: boolean;
  someSelected: boolean;
  onToggleAll: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = someSelected;
  }, [someSelected]);
  return (
    <th className="px-3 py-3 w-10">
      <input
        ref={ref}
        type="checkbox"
        aria-label="全選択"
        checked={allSelected}
        onChange={onToggleAll}
        onClick={(e) => e.stopPropagation()}
        className="w-4 h-4 accent-blue-600"
      />
    </th>
  );
}

export function RenewalListSelectTd({
  name,
  selected,
  onToggle,
}: {
  name: string;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <td className="px-3 py-3 w-10" onClick={(e) => e.stopPropagation()}>
      <input
        type="checkbox"
        aria-label={`${name || "行"}を選択`}
        checked={selected}
        onChange={onToggle}
        onClick={(e) => e.stopPropagation()}
        className="w-4 h-4 accent-blue-600"
      />
    </td>
  );
}
