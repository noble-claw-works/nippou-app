// SameNameConfirmDialog.tsx — W6b 裁定⑤: 新規世帯の保存前に「同じ名前の世帯があります」を確認する
// 候補（世帯名・世帯主名・登録日）と「この世帯を開く」「別の世帯として登録する」「戻る」を出す。
import type { SameNameHousehold } from "../../utils/sameNameHousehold";

interface Props {
  hits: SameNameHousehold[];
  onOpen: (householdId: string) => void;
  onCreateAnyway: () => void;
  onBack: () => void;
}

const fmtDate = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("ja-JP", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      })
    : "登録日不明";

export function SameNameConfirmDialog({ hits, onOpen, onCreateAnyway, onBack }: Props) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="same-name-confirm-title"
      data-testid="same-name-confirm"
    >
      <div className="absolute inset-0 bg-black/40" onClick={onBack} />
      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3">
        <h2 id="same-name-confirm-title" className="font-semibold text-gray-900">
          同じ名前の世帯があります
        </h2>
        <p className="text-sm text-gray-600">
          同じ世帯なら、既存の世帯を開いてください。別の世帯なら、このまま登録できます。
        </p>
        <ul className="space-y-2 max-h-60 overflow-y-auto">
          {hits.map(({ household, headName }) => (
            <li
              key={household.id}
              className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2"
            >
              <div className="flex flex-col min-w-0 text-sm">
                <span className="font-medium text-gray-800">{household.name}</span>
                <span className="text-xs text-gray-500">
                  世帯主: {headName || "未登録"} · 登録日: {fmtDate(household.createdAt)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpen(household.id)}
                className="ml-auto shrink-0 px-2 py-1 text-xs text-blue-700 border border-blue-300 rounded hover:bg-blue-50"
              >
                この世帯を開く
              </button>
            </li>
          ))}
        </ul>
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            戻る
          </button>
          <button
            type="button"
            onClick={onCreateAnyway}
            className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            別の世帯として登録する
          </button>
        </div>
      </div>
    </div>
  );
}
