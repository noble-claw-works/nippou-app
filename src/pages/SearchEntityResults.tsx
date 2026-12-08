import { useNavigate } from "react-router-dom";
import { useAppStore } from "../store";
import { EmptyState } from "../components/ui/EmptyState";

/** H4: 案件・顧客（世帯）検索結果。キーワードは案件名/顧客名の部分一致（大文字小文字無視） */
function matchesKeyword(text: string | undefined, keyword: string): boolean {
  return !!text && text.toLowerCase().includes(keyword.trim().toLowerCase());
}

export function SearchEntityResults({
  kind,
  keyword,
}: {
  kind: "opportunities" | "customers";
  keyword: string;
}) {
  const navigate = useNavigate();
  const { opportunities, customers } = useAppStore();
  const kw = keyword.trim();

  if (!kw) {
    return (
      <p className="text-sm text-gray-500 py-4">
        キーワードを入力して検索してください
      </p>
    );
  }

  if (kind === "opportunities") {
    const hits = opportunities.filter(
      (o) =>
        matchesKeyword(o.title, kw) ||
        matchesKeyword(customers.find((c) => c.id === o.householdId)?.name, kw),
    );
    return (
      <div data-testid="search-opportunity-results">
        <p className="text-sm text-gray-500 mb-3">
          案件の検索結果 ({hits.length} 件)
        </p>
        {hits.length === 0 ? (
          <EmptyState icon="🔍" title="条件に一致する案件がありません" />
        ) : (
          <div className="space-y-2">
            {hits.slice(0, 30).map((o) => (
              <button
                key={o.id}
                onClick={() => navigate(`/opportunities/${o.id}`)}
                className="w-full text-left bg-white rounded-xl border border-gray-200 p-3 hover:border-blue-200"
              >
                <p className="text-sm font-medium text-gray-900">{o.title}</p>
                <p className="text-xs text-gray-500">
                  {customers.find((c) => c.id === o.householdId)?.name ?? "-"}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const hits = customers.filter((c) => matchesKeyword(c.name, kw));
  return (
    <div data-testid="search-customer-results">
      <p className="text-sm text-gray-500 mb-3">
        顧客（世帯）の検索結果 ({hits.length} 件)
      </p>
      {hits.length === 0 ? (
        <EmptyState icon="🔍" title="条件に一致する顧客がありません" />
      ) : (
        <div className="space-y-2">
          {hits.slice(0, 30).map((c) => (
            <button
              key={c.id}
              onClick={() => navigate(`/households/${c.id}`)}
              className="w-full text-left bg-white rounded-xl border border-gray-200 p-3 hover:border-blue-200"
            >
              <p className="text-sm font-medium text-gray-900">{c.name}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
