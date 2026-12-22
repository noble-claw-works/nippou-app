// ProductDatesSummary.tsx — 商品ごとの 契約予定日・契約日・成立日 の表示（#305）。編集は商品の編集モーダル
import type { ProposalProduct } from "../../types";
import { productDateFields, productDate } from "../../utils/productDates";

function fmt(v: string): string {
  const [y, m, d] = v.split("-");
  return y && m && d ? `${y}/${m}/${d}` : v;
}

export function ProductDatesSummary({ pp }: { pp: Pick<ProposalProduct, "id" | "milestones" | "productCategory"> }) {
  return (
    <dl
      className="flex flex-wrap gap-x-4 gap-y-1 text-sm"
      data-testid={`pp-dates-${pp.id}`}
    >
      {productDateFields([pp.productCategory]).map(({ key, label }) => {
        const v = productDate(pp, key);
        return (
          <div key={key} className="flex items-baseline gap-1.5" data-testid={`pp-date-${key}`}>
            <dt className="text-gray-600">{label}</dt>
            <dd className={v ? "text-gray-900 tabular-nums" : "text-gray-600"}>{v ? fmt(v) : "—"}</dd>
          </div>
        );
      })}
    </dl>
  );
}
