// InsuranceProductsTab.tsx — 管理画面「保険商品」タブ（W7・システム管理者のみ）
// 保険会社ごとの商品名候補マスタ。提案商品の商品名入力アシストの候補になる。
import { useState } from "react";
import { Plus } from "lucide-react";
import { useAppStore } from "../../store";
import type { ProductCategory } from "../../types";
import { PRODUCT_CATEGORY_LABELS } from "../../components/opportunity/proposalProductMeta";

export function InsuranceProductsTab({ canEdit }: { canEdit: boolean }) {
  const {
    insuranceCompanies,
    insuranceProducts,
    addInsuranceProduct,
    updateInsuranceProduct,
    setInsuranceProductActive,
    addToast,
  } = useAppStore();
  const companies = [...insuranceCompanies].sort((a, b) => a.order - b.order);
  const [insurerId, setInsurerId] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ProductCategory | "">("");
  const [filter, setFilter] = useState("");

  const companyName = (id: string) =>
    insuranceCompanies.find((c) => c.id === id)?.name ?? "（不明）";

  const rows = [...insuranceProducts]
    .filter((p) => !filter || p.insurerId === filter)
    .sort(
      (a, b) =>
        (insuranceCompanies.find((c) => c.id === a.insurerId)?.order ?? 999) -
          (insuranceCompanies.find((c) => c.id === b.insurerId)?.order ?? 999) ||
        a.order - b.order,
    );

  const handleAdd = () => {
    const n = name.trim();
    if (!insurerId || !n) return;
    if (insuranceProducts.some((p) => p.insurerId === insurerId && p.name === n)) {
      alert("同じ保険会社に同じ商品名が既にあります");
      return;
    }
    const maxOrder = insuranceProducts
      .filter((p) => p.insurerId === insurerId)
      .reduce((m, p) => Math.max(m, p.order), 0);
    addInsuranceProduct({
      insurerId,
      name: n,
      category: category || undefined,
      isActive: true,
      order: maxOrder + 1,
    });
    setName("");
  };

  return (
    <div className="space-y-4" data-testid="insurance-products-tab">
      <p className="text-xs text-gray-500">
        無効にした商品は候補に出ません。データは残り、いつでも有効に戻せます。
      </p>
      <p className="text-xs text-gray-500">
        提案商品の「商品名」入力で、保険会社を選ぶと候補に出る商品です。現在は仮データです（正式リストは確定後に差し替え）。
      </p>
      {canEdit && (
        <div className="flex flex-wrap gap-2 items-end bg-white border border-gray-200 rounded-lg p-3">
          <label className="text-xs text-gray-600">
            保険会社
            <select
              aria-label="新規商品の保険会社"
              className="block border border-gray-300 rounded px-2 py-1 text-sm"
              value={insurerId}
              onChange={(e) => setInsurerId(e.target.value)}
            >
              <option value="">選択してください</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-gray-600">
            商品名
            <input
              aria-label="新規商品名"
              className="block border border-gray-300 rounded px-2 py-1 text-sm"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="text-xs text-gray-600">
            種目
            <select
              aria-label="新規商品の種目"
              className="block border border-gray-300 rounded px-2 py-1 text-sm"
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategory | "")}
            >
              <option value="">未設定</option>
              {Object.entries(PRODUCT_CATEGORY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={handleAdd}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            <Plus className="w-4 h-4" />
            追加
          </button>
        </div>
      )}
      <label className="text-xs text-gray-600 block">
        保険会社で絞り込み
        <select
          aria-label="保険会社で絞り込み"
          className="ml-2 border border-gray-300 rounded px-2 py-1 text-sm"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">すべて</option>
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <table className="w-full text-sm bg-white border border-gray-200 rounded-lg">
        <thead>
          <tr className="text-left text-xs text-gray-500 border-b">
            <th className="p-2">保険会社</th>
            <th className="p-2">商品名</th>
            <th className="p-2">種目</th>
            <th className="p-2">有効</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr
              key={p.id}
              className={"border-b last:border-0" + (p.isActive ? "" : " bg-gray-50 text-gray-400")}
              data-inactive={p.isActive ? undefined : "true"}
            >
              <td className="p-2 whitespace-nowrap">{companyName(p.insurerId)}</td>
              <td className="p-2">
                {canEdit ? (
                  <input
                    aria-label={`${p.name} 商品名`}
                    className="border border-gray-300 rounded px-2 py-1 w-full"
                    defaultValue={p.name}
                    onBlur={(e) => {
                      const v = e.target.value.trim();
                      if (v && v !== p.name) updateInsuranceProduct(p.id, { name: v });
                    }}
                  />
                ) : (
                  p.name
                )}
              </td>
              <td className="p-2">
                {canEdit ? (
                  <select
                    aria-label={`${p.name} 種目`}
                    className="border border-gray-300 rounded px-1 py-1"
                    value={p.category ?? ""}
                    onChange={(e) =>
                      updateInsuranceProduct(p.id, {
                        category: (e.target.value || undefined) as ProductCategory | undefined,
                      })
                    }
                  >
                    <option value="">未設定</option>
                    {Object.entries(PRODUCT_CATEGORY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                ) : p.category ? (
                  PRODUCT_CATEGORY_LABELS[p.category]
                ) : (
                  "—"
                )}
              </td>
              <td className="p-2">
                <input
                  type="checkbox"
                  aria-label={`${p.name} 有効`}
                  checked={p.isActive}
                  disabled={!canEdit}
                  onChange={(e) => {
                    setInsuranceProductActive(p.id, e.target.checked);
                    addToast({
                      type: "success",
                      message: e.target.checked
                        ? p.name + "を有効にしました。案件の商品名の候補に出るようになります"
                        : p.name + "を無効にしました。案件の商品名の候補に出なくなります",
                    });
                  }}
                />
                {!p.isActive && (
                  <span
                    data-testid="inactive-badge"
                    className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-gray-200 text-gray-600"
                  >
                    無効
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
