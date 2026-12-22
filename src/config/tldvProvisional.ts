/**
 * tldv改修の仮置き値。主上確定で値だけ差し替える（00_decisions / 01_analysis Q1〜Q9）。
 * 仮置き値はここ以外に書かない。後続WPは自分のキーの追記のみ。
 */
export const TLDV_PROVISIONAL = {
  /**
   * Q1（主上確定 2026-12-22）: 一部の商品だけ成立の案件 → 商談中のまま。全商品成立のときだけ成約。
   * 案件の段階は「生きている（失注・見送りでない）商品のうち一番進んでいない商品の段階」。
   */
  partialEstablishedOutcome: "open" as "open" | "won",
  /** Q2（主上未確定）: 商品名の必須 */
  productNameRequired: true,
  /** Q3（主上未確定）: 活動記録の修正・削除 → 'own'(本人のみ・1件単位) | 'none' | 'any' */
  activityEditPolicy: "own" as "own" | "none" | "any",
  /** Q4（主上未確定）: 全角スペース正規化 → 'onLoad'(読込時に一括変換) | 'onSave' */
  nameNormalizeTiming: "onLoad" as "onLoad" | "onSave",
  /** Q5（主上未確定）: 商品状態の色（Tailwind クラス。WP-7） */
  productStateStyle: {
    proposing: { label: "提案中", className: "bg-white text-gray-900 border border-gray-300" },
    application: { label: "契約予定", className: "bg-blue-50 text-blue-900" },
    contract: { label: "契約", className: "bg-green-50 text-green-900" },
    established: { label: "成立", className: "bg-gray-100 text-gray-700" },
    lost: { label: "失注", className: "bg-gray-100 text-gray-600 line-through" },
  },
  /** Q6（主上未確定）: 対応記録が入ったら更新案件を「対応中」にする */
  renewalInProgressOnActivity: true,
  /** Q7（主上未確定）: 解約理由（value→状態） */
  cancelReasons: [
    { value: "switch_competitor", label: "他社へ切替", status: "lost_to_competitor" },
    { value: "vehicle_disposed", label: "車両売却・廃車", status: "cancelled" },
    { value: "other", label: "その他", status: "cancelled" },
  ],
  /** Q8（主上未確定）: 集計表（合計行・小計行）は並べ替え対象外 */
  sortExcludesSummaryRows: true,
  /** Q9（主上未確定）: 世帯員に追加する項目 */
  personContactFields: ["mobile", "email", "licenseExpiry", "licenseColor"],
  /** 免許期限の注意しきい値（月）。AT-10-5 */
  licenseAlertMonths: 3,
} as const;

export type CancelReason = (typeof TLDV_PROVISIONAL.cancelReasons)[number]["value"];
