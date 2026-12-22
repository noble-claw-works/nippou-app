/**
 * opportunityStage.ts — 案件ステージ律速ロジック
 *
 * ADR-B3 §B3-3 / §B3-4 + ADR-B4 v2 §B4-3 準拠 (2026-08-07)
 * 全関数が純関数（副作用なし）。UI・集計・テストから共用。
 *
 * 主な変更点（ADR-B4 v2）:
 * - 7タブ語彙更新: first_consult/lifeplan/proposed/contract_pending/contract/issued/lost
 * - stageFromMilestones(): 日付→9段 stage 導出（確定真理値表）
 * - effectiveStage(): 日付正本＋既存seedフォールバック（律速統合）
 * - tabOf(): 7タブ・日付駆動版
 * - latestProposalDate(): proposals 最新ラウンド or milestones.proposalDate
 * - TAB_META, stageToTabKey: 7タブ single source
 * - isVisited(): 廃止（stageFromMilestones に吸収。後方互換エクスポートとして残す）
 */

import type {
  Opportunity,
  OpportunityStage,
  LegacyOpportunityStage,
  ContractMilestones,
} from "../types";
import { opportunityOutcome } from "./opportunityOutcome";
import { productDateStage } from "./productDates";

// ─── 7段（B1）。タブ・ステージ・ファネルは同じキーで一本化 ─────────────────────
/** 7タブキー型 = ステージ型（B1 で内部も 7 値になった） */
export type StageTabKey7 = OpportunityStage;

/** 進行順（lost は終端で別扱い） */
export const STAGE_ORDER_7: OpportunityStage[] = [
  "first_consult",
  "lifeplan",
  "proposed",
  "revising", // G2: 修正（8段化。定数名 STAGE_ORDER_7 は互換のため据え置き）
  "contract_pending",
  "contract",
  "issued",
];

/** Funnel 順序（lost は funnel 外）。STAGE_ORDER_7 と同一 */
export const FUNNEL_ORDER: OpportunityStage[] = STAGE_ORDER_7;

export { isActiveOpp, householdActiveOpps, representativeOpp, tabOf, isVisited } from "./opportunityStageSelectors";

// Funnel インデックス取得（funnel 外の stage は -1）
function funnelIndex(stage: OpportunityStage): number {
  return FUNNEL_ORDER.indexOf(stage);
}

/** 7タブ定義（left→right 順）。single source */
export const TAB_META: Array<{ key: StageTabKey7; label: string }> = [
  { key: "first_consult", label: "初回相談" },
  { key: "lifeplan", label: "LP提案" },
  { key: "proposed", label: "提案" },
  { key: "revising", label: "修正" },
  { key: "contract_pending", label: "契約予定" },
  { key: "contract", label: "契約" },
  { key: "issued", label: "成立" },
  { key: "lost", label: "失注" },
];

/** 各段 → 進入日（milestones のキー） */
export const STAGE_MILESTONE_KEY: Record<OpportunityStage, keyof ContractMilestones> = {
  first_consult: "firstConsultDate",
  lifeplan: "lifePlanDate",
  proposed: "proposalDate",
  revising: "revisionDate",
  contract_pending: "applicationDate",
  contract: "contractDate",
  issued: "establishedDate",
  lost: "lostDate",
};

/** 旧9段 → 7段（Q1 主上OK 2026-11-20） */
export const LEGACY_STAGE_MAP: Record<LegacyOpportunityStage, OpportunityStage> = {
  approach: "first_consult",
  fact_finding: "first_consult",
  needs_analysis: "lifeplan",
  proposal: "proposed",
  negotiation: "proposed",
  application: "contract_pending",
  underwriting: "contract",
};

const STAGE_SET = new Set<string>([...STAGE_ORDER_7, "lost"]);

/** 旧値 → 7値。7値ならそのまま（冪等）。不明値・空は first_consult */
export function normalizeStage(s: string | undefined | null): OpportunityStage {
  if (s && STAGE_SET.has(s)) return s as OpportunityStage;
  if (s && s in LEGACY_STAGE_MAP) return LEGACY_STAGE_MAP[s as LegacyOpportunityStage];
  return "first_consult";
}

/** 旧9段の値か（移行判定用） */
export function isLegacyStage(s: string | undefined | null): boolean {
  return !!s && !STAGE_SET.has(s);
}

/** 日付を持つ段のうち、target より後ろの段（戻し時に消す日付の対象） */
export function stagesAfter(target: OpportunityStage): OpportunityStage[] {
  const idx = STAGE_ORDER_7.indexOf(target);
  if (idx < 0) return []; // lost への遷移は後ろ無し
  return STAGE_ORDER_7.slice(idx + 1);
}

// ─── ADR-B4 v2 §B4-3-1. 提案日: proposals 最新ラウンド or milestones fallback ───
/**
 * 案件の「提案日」を返す。
 * proposals がある場合は最新ラウンドの proposalDate、なければ milestones.proposalDate。
 */
export function latestProposalDate(opp: Opportunity): string | undefined {
  if (opp.proposals && opp.proposals.length > 0) {
    return opp.proposals.reduce((latest, round) =>
      round.proposalDate > latest.proposalDate ? round : latest,
    ).proposalDate;
  }
  return opp.milestones?.proposalDate;
}

/**
 * 案件の「修正日」。proposals があれば最新ラウンド（proposalDate 最大）の revisedDate、
 * 無ければ milestones.revisionDate。両方あれば遅い方。
 */
export function latestRevisionDate(opp: Opportunity): string | undefined {
  let fromRounds: string | undefined;
  if (opp.proposals && opp.proposals.length > 0) {
    fromRounds = opp.proposals.reduce((latest, round) =>
      round.proposalDate > latest.proposalDate ? round : latest,
    ).revisedDate;
  }
  const fromMs = opp.milestones?.revisionDate;
  if (fromRounds && fromMs) return fromRounds > fromMs ? fromRounds : fromMs;
  return fromRounds ?? fromMs;
}

// ─── ADR-B4 v2 §B4-3-1. 日付→9段 stage 導出（確定真理値表） ────────────────────
/**
 * milestones の日付から 9段 funnel stage を導出する。
 * 真理値表（上から順・早い者勝ち）:
 *   1. lostDate あり     → 'lost'       (失注・最優先)
 *   2. establishedDate あり → 'issued'   (成立)
 *   3. contractDate あり    → 'contract' (契約)
 *   4. applicationDate あり → 'contract_pending' (契約予定)
 *   5. proposalDate あり    → 'proposed' (提案)
 *   6. lifePlanDate あり    → 'lifeplan' (LP提案)
 *   7. firstConsultDate あり → 'first_consult' (初回相談)
 *   8. どの日付も無い       → 'first_consult' (日付ゼロ)
 *
 * @param opp - 案件（proposals の latestProposalDate 参照に使用）
 * @param m - 判定対象の milestones（案件 or 商品個別）
 */
export function stageFromMilestones(
  opp: Opportunity,
  m: ContractMilestones | undefined,
): OpportunityStage {
  // milestones 満者も proposals もない場合は approach
  if (!m && !opp.proposals?.length) return "first_consult";
  const lostDate = m?.lostDate;
  if (lostDate != null) return "lost";
  if (m?.establishedDate != null) return "issued";
  if (m?.contractDate != null) return "contract";
  if (m?.applicationDate != null) return "contract_pending";
  // 提案日: 案件の milestones と同一（または未設定）の場合は latestProposalDate を使う（proposals 統合）
  const pr =
    m === opp.milestones || m == null
      ? latestProposalDate(opp)
      : m.proposalDate;
  const rv =
    m === opp.milestones || m == null
      ? latestRevisionDate(opp)
      : m.revisionDate;
  // G2: 修正日が提案日以後（同日含む）なら「修正」
  if (rv != null && (pr == null || rv >= pr)) return "revising";
  if (pr != null) return "proposed";
  if (m?.lifePlanDate != null) return "lifeplan";
  if (m?.firstConsultDate != null) return "first_consult";
  return "first_consult";
}

// ─── ADR-B4 v2 §B4-3-2. effectiveStage（日付正本＋既存seedフォールバック・律速統合） ──
/**
 * 案件の「実効ステージ」を返す。
 *
 * 日付駆動（ADR-B4 v2）:
 *   - milestones/proposals が1つでも存在する → stageFromMilestones で導出し律速統合
 *   - 全て空（既存 seed 互換）→ opp.stage（手動ステージ）をそのまま返す
 *
 * 律速（ADR-B3 §B3-3-1）:
 *   - 個別 milestones を持つ商品がある場合、全商品（含む案件）の stage のうち
 *     FUNNEL_ORDER で最も手前（index 最小）のものに律速
 */
export function effectiveStage(opp: Opportunity): OpportunityStage {
  const s = rawEffectiveStage(opp);
  // WP-A: 「成立（issued）」は全商品成立（成約）のときだけ。一部成立などは「契約」止まり
  if (s === "issued" && opportunityOutcome(opp) !== "won") return "contract";
  return s;
}

function rawEffectiveStage(opp: Opportunity): OpportunityStage {
  // 終端ステージは律速計算せず即返す（手動 stage=lost。issued は成約時のみ上位で確定）
  if (opp.stage === "lost") return "lost";
  if (opp.stage === "issued" && opportunityOutcome(opp) === "won") return "issued";

  // milestones/proposals が1つでも存在するか確認
  const hasAnyDateMilestone =
    (opp.milestones != null &&
      Object.keys(opp.milestones).some(
        (k) => opp.milestones![k as keyof ContractMilestones] != null,
      )) ||
    (opp.proposals != null && opp.proposals.length > 0) ||
    opp.proposalProducts.some(
      (p) =>
        p.milestones != null &&
        Object.keys(p.milestones).some(
          (k) => p.milestones![k as keyof ContractMilestones] != null,
        ),
    );

  if (hasAnyDateMilestone) {
    // 日付駆動パス: stageFromMilestones で案件 stage を導出
    const oppStage = stageFromMilestones(opp, opp.milestones);

    // 失注は最優先（律速不要）
    if (oppStage === "lost") return "lost";

    // 主上確定 2026-12-22: 案件の段階＝生きている（失注・見送りでない）商品のうち
    // 一番進んでいない商品の段階。商品に日付が無ければ案件側の段階を引き継ぐ
    const live = opp.proposalProducts.filter(
      (p) => p.stage !== "lost" && p.milestones?.lostDate == null,
    );
    if (live.length === 0) return oppStage;

    const stages = live
      .map((p) => productDateStage(p) ?? oppStage)
      .filter((s) => funnelIndex(s) >= 0);
    if (stages.length === 0) return oppStage;

    return stages.reduce((acc, s) =>
      funnelIndex(s) < funnelIndex(acc) ? s : acc,
    );
  }

  // 日付ゼロパス: 手動ステージ + 商品個別ステージによる律速（ADR-B3 互換）
  const productLegacyStages = opp.proposalProducts
    .map((p) => p.stage)
    .filter((s): s is OpportunityStage => s != null);

  if (productLegacyStages.length === 0) {
    return opp.stage;
  }

  // 案件ステージ自身も候補に含める
  const candidates = [...productLegacyStages, opp.stage];
  const rankable = candidates.filter((s) => funnelIndex(s) >= 0);

  if (rankable.length === 0) return opp.stage;

  return rankable.reduce((acc, s) =>
    funnelIndex(s) < funnelIndex(acc) ? s : acc,
  );
}

// ─── B3-3-2. ⚠️ 不揃い判定 ────────────────────────────────────────────────────
const MILESTONE_KEYS = [
  "firstConsultDate",
  "lifePlanDate",
  "proposalDate",
  "revisionDate",
  "applicationDate",
  "contractDate",
  "establishedDate",
  "lostDate",
] as const;

type MilestoneKey = (typeof MILESTONE_KEYS)[number];

/**
 * 案件の商品間でステージ or 日付が揃っていなければ true（⚠️マーカー）。
 * 単一商品 or 商品なしは必ず false（不揃いになりようがない）。
 */
export function isRagged(opp: Opportunity): boolean {
  const products = opp.proposalProducts;
  if (products.length <= 1) return false;

  // (1) ステージの不揃い:
  //   全商品の実効ステージ（個別 or 案件継承）が単一値でない
  const perProductStage = products.map((p) =>
    p.milestones
      ? stageFromMilestones(opp, p.milestones)
      : (p.stage ?? effectiveStage(opp)),
  );
  const distinctStages = new Set(perProductStage);
  if (distinctStages.size > 1) return true;

  // (2) 日付の不揃い:
  //   いずれかのマイルストーンキーについて、
  //   「入っている商品」と「未入力の商品」が混在する
  for (const key of MILESTONE_KEYS) {
    const presenceList = products.map((p) => {
      const val =
        (p.milestones?.[key as MilestoneKey] ??
          opp.milestones?.[key as MilestoneKey]) != null;
      return val;
    });
    const distinctPresence = new Set(presenceList);
    if (distinctPresence.size > 1) return true;
  }

  return false;
}

// ─── B3-3-3. 代表「契約予定日」導出 ─────────────────────────────────────────────
/**
 * 案件行に出す契約予定日。
 * 商品個別 applicationDate がある場合は最も遅い日付（律速側）。
 * なければ案件の expectedCloseDate（既存・申込予定日）。
 */
export function effectiveExpectedCloseDate(
  opp: Opportunity,
): string | undefined {
  const dates = opp.proposalProducts
    .map((p) => p.milestones?.applicationDate)
    .filter((d): d is string => d != null);

  if (dates.length > 0) {
    return dates.reduce((acc, d) => (d > acc ? d : acc));
  }
  return opp.expectedCloseDate;
}
