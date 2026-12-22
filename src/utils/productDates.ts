// =====================================================
// productDates.ts — 商品ごとの 契約予定日・契約日・成立日（#305 主上指示 2026-12-21）
//  - 日付は商品（ProposalProduct.milestones）が持つ。案件単位の3日付は廃止（旧データは商品へ移す）
//  - applicationDate=契約予定日 / contractDate=契約日 / establishedDate=成立日（いずれも任意）
// =====================================================
import type { ContractMilestones, Opportunity, OpportunityStage, ProposalProduct } from "../types";
import { establishmentLabel, LABEL_ESTABLISHED } from "./establishmentLabel";

export type ProductDateKey = "applicationDate" | "contractDate" | "establishedDate";

export const PRODUCT_DATE_FIELDS: ReadonlyArray<{ key: ProductDateKey; label: string }> = [
  { key: "applicationDate", label: "契約予定日" },
  { key: "contractDate", label: "契約日" },
  { key: "establishedDate", label: LABEL_ESTABLISHED },
];

/** 種目に応じて成立日の見出しを切り替えた日付項目（損保=始期日 / 生保=成立日 / 混在=成立日/始期日）。categories 省略=成立日 */
export function productDateFields(
  categories: ReadonlyArray<string | undefined> = [],
): ReadonlyArray<{ key: ProductDateKey; label: string }> {
  const est = establishmentLabel(categories);
  return PRODUCT_DATE_FIELDS.map((f) => (f.key === "establishedDate" ? { ...f, label: est } : f));
}

/**
 * 旧 inceptionDate（始期日。2026-12-22 廃止）を establishedDate へ統一する。
 * establishedDate が空なら inceptionDate の値を移し、inceptionDate は外す。案件・商品の両方の milestones が対象。変更なしなら同じ参照を返す
 */
function unifyMilestones(m: ContractMilestones | undefined): ContractMilestones | undefined {
  if (!m || !("inceptionDate" in m)) return m;
  const { inceptionDate, ...rest } = m;
  return !rest.establishedDate && inceptionDate ? { ...rest, establishedDate: inceptionDate } : rest;
}

export function unifyInceptionDate<T extends Opportunity>(opp: T): T {
  const om = unifyMilestones(opp.milestones);
  const prods = opp.proposalProducts ?? [];
  const changedProducts = prods.some((p) => p.milestones && "inceptionDate" in p.milestones);
  if (om === opp.milestones && !changedProducts) return opp;
  return {
    ...opp,
    milestones: om,
    ...(changedProducts ? { proposalProducts: prods.map((p) => (p.milestones ? { ...p, milestones: unifyMilestones(p.milestones) } : p)) } : {}),
  };
}

const KEYS: ProductDateKey[] = PRODUCT_DATE_FIELDS.map((f) => f.key);

/** 商品の日付（空文字は未設定扱い） */
export function productDate(
  pp: Pick<ProposalProduct, "milestones">,
  key: ProductDateKey,
): string | undefined {
  const v = pp.milestones?.[key];
  return v ? v : undefined;
}

/** 商品の日付だけから決まる段（成立→契約→契約予定。なければ undefined） */
export function productDateStage(
  pp: Pick<ProposalProduct, "milestones">,
): OpportunityStage | undefined {
  if (productDate(pp, "establishedDate")) return "issued";
  if (productDate(pp, "contractDate")) return "contract";
  if (productDate(pp, "applicationDate")) return "contract_pending";
  return undefined;
}

function liveProducts(opp: Pick<Opportunity, "proposalProducts">): ProposalProduct[] {
  return (opp.proposalProducts ?? []).filter((p) => p.stage !== "lost");
}

/**
 * 案件としての代表日付（集計用）。
 *  契約予定日=最も遅い / 契約日・成立日=最も早い（最初にその段に達した日）。
 *  どの商品にも無ければ旧データ（案件側）を読む。
 */
export function oppProductDate(
  opp: Pick<Opportunity, "proposalProducts" | "milestones">,
  key: ProductDateKey,
): string | undefined {
  const ds = liveProducts(opp)
    .map((p) => productDate(p, key))
    .filter((d): d is string => d != null)
    .sort();
  if (ds.length > 0) return key === "applicationDate" ? ds[ds.length - 1] : ds[0];
  const legacy = opp.milestones?.[key];
  return legacy ? legacy : undefined;
}

/** 案件側の3日付（旧データ）を、失注でない全商品の空欄へ移して案件側から外す。変更なしなら同じ参照を返す */
export function moveOppContractDatesToProducts<T extends Opportunity>(input: T): T {
  const opp = unifyInceptionDate(input); // 旧 inceptionDate → establishedDate（読込時の正規化）
  const m = opp.milestones;
  if (!m || !KEYS.some((k) => m[k] != null)) return opp;
  if (liveProducts(opp).length === 0) return opp; // 移し先が無ければ案件側に残す（日付を失わない）
  const rest: ContractMilestones = { ...m };
  for (const k of KEYS) delete rest[k];
  const products = (opp.proposalProducts ?? []).map((p) => {
    if (p.stage === "lost") return p;
    const pm: ContractMilestones = { ...(p.milestones ?? {}) };
    for (const k of KEYS) {
      if (m[k] && !pm[k]) (pm as Record<string, string>)[k] = m[k] as string;
    }
    return { ...p, milestones: pm };
  });
  return { ...opp, milestones: rest, proposalProducts: products };
}

