export const PRODUCT_CATEGORY_LABELS: Record<string, string> = {
  life: "生命保険",
  medical: "医療保険",
  cancer: "がん保険",
  income: "就業不能保険",
  nursing: "介護保険",
  savings: "学資・貯蓄",
  auto: "自動車保険",
  fire: "火災保険",
  liability: "賠償責任保険",
  other: "その他",
};

export const LOST_REASON_LABELS: Record<string, string> = {
  price: "保険料が高い",
  competitor: "他社に決まった",
  family_oppose: "家族の反対",
  health_decline: "健康上の理由で加入不可",
  no_need: "必要性を感じない",
  timing: "タイミングが合わない",
  budget: "予算不足",
  undecided: "検討を保留",
  lost_contact: "連絡が取れなくなった",
  other: "その他",
};

/** F5: 「成約契約」タブの名称。発行済み契約の件数と、提案中の商品件数を併記して 0 表示の不安を防ぐ */
export function issuedPoliciesTabLabel(issuedCount: number, proposedCount: number): string {
  return proposedCount > 0
    ? `📜 成約契約 (${issuedCount}) ／ 提案中 ${proposedCount}件`
    : `📜 成約契約 (${issuedCount})`;
}
