// まとめ入力: 商品の3日付（契約予定日・契約日・成立日）の表示・編集ヘルパー（#305 D-1）
// 日付は商品（ProposalProduct.milestones）が持つ。案件単位には書かない（商品が無いときだけ案件単位に置く）
import type { ContractMilestones, Opportunity, ProposalProduct } from "../../types";
import type { ProductDateKey } from "../../utils/productDates";

export const PRODUCT_DATE_KEYS: ReadonlyArray<string> = ["applicationDate", "contractDate", "establishedDate"];

export const isProductDateKey = (k: string): k is ProductDateKey => PRODUCT_DATE_KEYS.includes(k);

export const MIXED_DATES_NOTE = "商品ごとに異なります（案件詳細の提案商品で編集）";

const live = (products: ProposalProduct[] | undefined) => (products ?? []).filter((p) => p.stage !== "lost");

/** 表示値。商品が無ければ案件単位の値。商品の値がすべて同じならその値、違えば mixed */
export function shownProductDate(
  products: ProposalProduct[] | undefined,
  oppMilestones: ContractMilestones | undefined,
  key: ProductDateKey,
): { value: string | undefined; mixed: boolean } {
  const ps = live(products);
  if (ps.length === 0) return { value: oppMilestones?.[key] || undefined, mixed: false };
  const set = new Set(ps.map((p) => p.milestones?.[key] || ""));
  if (set.size > 1) return { value: undefined, mixed: true };
  return { value: [...set][0] || undefined, mixed: false };
}

/** 失注以外の全商品の同じ日付へ書く（失注商品はそのまま） */
export function setProductDate(products: ProposalProduct[], key: ProductDateKey, value: string | undefined): ProposalProduct[] {
  return products.map((p) => {
    if (p.stage === "lost") return p;
    const m: ContractMilestones = { ...(p.milestones ?? {}) };
    if (value) (m as Record<string, string>)[key] = value;
    else delete m[key];
    return { ...p, milestones: m };
  });
}

/** 順序警告・入力済バッジ用: 案件単位 milestones に商品の表示値を重ねる（商品ごとに違う日付は空扱い） */
export function effectiveMilestones(products: ProposalProduct[] | undefined, m: ContractMilestones | undefined): ContractMilestones {
  const out: ContractMilestones = { ...(m ?? {}) };
  for (const k of PRODUCT_DATE_KEYS as ProductDateKey[]) {
    const v = shownProductDate(products, m, k).value;
    if (v) (out as Record<string, string>)[k] = v;
    else delete out[k];
  }
  return out;
}

/** 保存済み（ストア）の成立日があるか: いずれかの商品、または旧データの案件単位 */
export function hasSavedEstablished(saved: Pick<Opportunity, "proposalProducts" | "milestones"> | undefined): boolean {
  if (!saved) return false;
  return (saved.proposalProducts ?? []).some((p) => p.milestones?.establishedDate) || Boolean(saved.milestones?.establishedDate);
}
