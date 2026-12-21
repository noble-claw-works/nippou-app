// RenewalListModeToggle — 入力ビュー切替（閲覧 / 編集 / ペアMTG）
import { Eye, Pencil, Users } from "lucide-react";
import type { RenewalListViewMode } from "../utils/renewalListView";

const MODES = [
  ["view", "閲覧", Eye],
  ["edit", "編集", Pencil],
  ["pairMtg", "ペアMTG", Users],
] as const;

export function RenewalListModeToggle({
  mode,
  onChange,
}: {
  mode: RenewalListViewMode;
  onChange: (mode: RenewalListViewMode) => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-gray-200 overflow-hidden">
      {MODES.map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          className={`flex items-center gap-1 whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors ${
            mode === value
              ? "bg-blue-600 text-white"
              : "bg-white text-gray-600 hover:bg-gray-50"
          }`}
        >
          <Icon className="w-4 h-4" />
          {label}
        </button>
      ))}
    </div>
  );
}
