// SameNameHouseholdNotice.tsx — ゲートA 項目9: 「同じ名前の世帯があります」（非ブロッキング・ActiveOpportunityNotice と同じ流儀）
import { useAppStore } from "../../store";
import { findSameNameHouseholds } from "../../utils/sameNameHousehold";

interface Props {
  name: string;
  headName: string;
  onUseExisting: (householdId: string) => void;
}

export function SameNameHouseholdNotice({
  name,
  headName,
  onUseExisting,
}: Props) {
  const customers = useAppStore((s) => s.customers);
  const persons = useAppStore((s) => s.persons);
  const hits = findSameNameHouseholds(customers, persons, { name, headName });
  if (hits.length === 0) return null;
  return (
    <div
      role="note"
      data-testid="same-name-household-notice"
      className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-sm"
    >
      <p className="font-medium text-amber-800 text-xs">
        同じ名前の世帯があります
      </p>
      <p className="text-[11px] text-amber-700 mt-0.5">
        同じ世帯ならこちらを使ってください（このまま新規登録もできます）。
      </p>
      <ul className="mt-1.5 space-y-1">
        {hits.map(({ household, headName: h }) => {
          const registeredDate = household.createdAt
            ? new Date(household.createdAt).toLocaleDateString("ja-JP", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
              })
            : undefined;
          return (
            <li
              key={household.id}
              className="flex items-center gap-2 rounded bg-white px-2 py-1"
            >
              <div className="flex flex-col min-w-0">
                <span className="font-medium text-gray-800">
                  {household.name}
                </span>
                <span className="text-xs text-gray-500">
                  {h && <span>世帯主: {h}</span>}
                  {h && registeredDate && <span className="mx-1">·</span>}
                  {registeredDate && (
                    <span data-testid="same-name-registered-date">
                      登録日: {registeredDate}
                    </span>
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onUseExisting(household.id)}
                className="ml-auto shrink-0 text-xs text-blue-600 underline"
              >
                この世帯を使う
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
