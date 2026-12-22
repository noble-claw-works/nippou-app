// =====================================================
// opportunityProgress.ts — 案件の進捗（ステージ・日付・履歴・タスク等）を更新する唯一の純関数 (#305 H1/H2)
//  - 案件詳細「ステージを変更」(stage_selector) と 日報「商談活動報告」(activity_report) の両方が使う
//  - 日報経路は前進のみ・空欄日付のみ埋める（冪等）。戻し・失注は selector のみ
// =====================================================
import type {
  ConfidenceUnified,
  ContractMilestones,
  DeficiencyItem,
  LostReason,
  Opportunity,
  OpportunityActivityReport,
  OpportunityStage,
  ProposalProduct,
  Task,
} from "../types";
import {
  FUNNEL_ORDER,
  STAGE_MILESTONE_KEY,
  normalizeStage,
} from "./opportunityStage";
import { applyStageMilestones } from "./stageMilestones";
import { currentStage } from "./currentStage";
import { moveOppContractDatesToProducts } from "./productDates";
import { generateTasksOnStageReached } from "./taskGenerator";
import { withDerivedOutcome } from "./opportunityOutcome";

export type ProgressSource = "stage_selector" | "activity_report";
export type ReachedMilestones = NonNullable<OpportunityActivityReport["reachedMilestones"]>;

export const REACHED_TO_STAGE: Record<keyof ReachedMilestones, OpportunityStage> = {
  firstConsult: "first_consult",
  lifePlan: "lifeplan",
  proposal: "proposed",
  revision: "revising",
  application: "contract_pending",
  contract: "contract",
  established: "issued",
};

export interface ProgressInput {
  source: ProgressSource;
  date: string; // 記録日 YYYY-MM-DD（selector=今日 / report=報告日）
  userId: string;
  targetStage?: OpportunityStage; // selector: 明示指定（戻し・失注含む）
  reachedMilestones?: ReachedMilestones; // report: チェックした局面（前進のみ）
  clearLaterDates?: boolean; // selector 既定 true / report は常に false 扱い
  /** r7: 日付保存の直後に段を同期するとき、保存前の段を渡す（進捗記録の無い案件は保存後の currentStage が既に移った先になるため） */
  fromStage?: OpportunityStage;
  note?: string;
  lostReason?: LostReason;
  lostReasonDetail?: string;
  nextAction?: string;
  nextActionDate?: string;
  confidence?: ConfidenceUnified;
  deficiencyNote?: string;
  sourceReportId?: string;
}

export interface ProgressResult {
  opp: Opportunity;
  stageChange: { from: OpportunityStage; to: OpportunityStage } | null;
  newTasks: Task[];
}

type Masters = Parameters<typeof generateTasksOnStageReached>[2];

const idx = (s: OpportunityStage) => FUNNEL_ORDER.indexOf(s);

/** 進行中の商品（失注でなく milestones を持つもの）。律速計算の対象と同じ */
function isLiveProduct(p: ProposalProduct): boolean {
  return p.stage !== "lost" && p.milestones != null;
}

function fillReachedDates(
  m: ContractMilestones | undefined,
  reached: ReachedMilestones,
  date: string,
): ContractMilestones {
  const out: ContractMilestones = { ...(m ?? {}) };
  for (const k of Object.keys(reached) as Array<keyof ReachedMilestones>) {
    if (!reached[k]) continue;
    const key = STAGE_MILESTONE_KEY[REACHED_TO_STAGE[k]];
    if (out[key] == null || out[key] === "") (out as Record<string, string>)[key] = date;
  }
  return out;
}

export function toChangedAt(date: string, now: Date): string {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return date === today ? now.toISOString() : new Date(`${date}T12:00:00+09:00`).toISOString();
}

function mergeDeficiency(
  list: DeficiencyItem[] | undefined,
  note: string | undefined,
  sourceReportId: string | undefined,
): DeficiencyItem[] | undefined {
  const text = note?.trim();
  if (!text) return list;
  const cur = list ?? [];
  if (sourceReportId) {
    const hit = cur.find((d) => d.sourceReportId === sourceReportId);
    if (hit) return cur.map((d) => (d === hit ? { ...d, detail: text } : d));
  }
  const item: DeficiencyItem = {
    id: sourceReportId ? `def-${sourceReportId}` : `def-${Date.now()}`,
    item: "日報の不備メモ",
    detail: text,
    resolved: false,
    sourceReportId,
  };
  return [...cur, item];
}

export function computeOpportunityProgress(
  opp: Opportunity,
  input: ProgressInput,
  masters: Masters,
  opts: { isLatestReport?: boolean; now?: Date } = {},
): ProgressResult {
  const now = opts.now ?? new Date();
  const from = input.fromStage ?? currentStage(opp); // D-4: 詳細・一覧と同じ現在段から進める
  const isReport = input.source === "activity_report";

  // 1. 目標段
  let to: OpportunityStage = from;
  const reached = input.reachedMilestones ?? {};
  if (isReport) {
    for (const k of Object.keys(reached) as Array<keyof ReachedMilestones>) {
      if (!reached[k]) continue;
      const st = REACHED_TO_STAGE[k];
      if (idx(st) > idx(to)) to = st; // 前進のみ
    }
  } else if (input.targetStage) {
    to = normalizeStage(input.targetStage);
  }
  const changed = to !== from;

  // 2. 日付（案件＋進行中の全商品）
  let milestones: ContractMilestones;
  let products = opp.proposalProducts;
  if (isReport) {
    milestones = fillReachedDates(opp.milestones, reached, input.date);
    products = products.map((p) =>
      isLiveProduct(p) ? { ...p, milestones: fillReachedDates(p.milestones, reached, input.date) } : p,
    );
  } else {
    const clear = { clearLaterDates: input.clearLaterDates };
    milestones = applyStageMilestones(opp.milestones, from, to, input.date, clear);
    if (to !== "lost") {
      products = products.map((p) => {
        if (!isLiveProduct(p)) return p;
        const pm = applyStageMilestones(p.milestones, from, to, input.date, clear);
        return { ...p, milestones: pm, ...(p.stage ? { stage: to } : {}) };
      });
    }
  }

  // 商品行の初回相談日（空欄のみ。milestones を持たない商品も対象）
  if (isReport ? reached.firstConsult : to === "first_consult") {
    products = products.map((p) =>
      p.stage !== "lost" && !p.firstConsultDate ? { ...p, firstConsultDate: input.date } : p,
    );
  }

  // 3. 段変化
  let next: Opportunity = moveOppContractDatesToProducts({
    ...opp,
    milestones,
    proposalProducts: products,
  });
  let newTasks: Task[] = [];
  if (changed) {
    let status = opp.status;
    let actualCloseDate = opp.actualCloseDate;
    if (to === "issued" || to === "lost") {
      status = to === "issued" ? "won" : "lost";
      actualCloseDate = actualCloseDate ?? input.date;
    } else if (opp.status === "won" || opp.status === "lost") {
      status = "open";
      actualCloseDate = undefined;
    }
    newTasks = generateTasksOnStageReached(
      { ...opp, tasks: opp.tasks ?? [] },
      to,
      masters,
      input.date,
    );
    next = {
      ...next,
      stage: to,
      status,
      actualCloseDate,
      stageHistory: [
        ...opp.stageHistory,
        {
          stage: to,
          changedAt: toChangedAt(input.date, now),
          changedByUserId: input.userId,
          note: input.note,
          source: input.source,
          sourceReportId: input.sourceReportId,
        },
      ],
      tasks: [...(opp.tasks ?? []), ...newTasks],
    };
    if (to === "lost") {
      next.lostReason = input.lostReason ?? opp.lostReason;
      next.lostReasonDetail = input.lostReasonDetail ?? opp.lostReasonDetail;
    }
    // WP-A: status は成立日から導出（成立日が揃わなければ issued にしない）
    next = withDerivedOutcome(next, input.date);
  }

  // 4. 付随項目
  if (input.confidence) next.confidence = input.confidence;
  if (isReport && opts.isLatestReport !== false) {
    if (input.nextAction?.trim()) next.nextAction = input.nextAction.trim();
    if (input.nextActionDate) next.nextActionDate = input.nextActionDate;
  }
  const defs = mergeDeficiency(opp.deficiencies, input.deficiencyNote, input.sourceReportId);
  if (defs !== opp.deficiencies) next.deficiencies = defs;
  next.updatedAt = now.toISOString();

  return { opp: next, stageChange: changed ? { from, to } : null, newTasks };
}
