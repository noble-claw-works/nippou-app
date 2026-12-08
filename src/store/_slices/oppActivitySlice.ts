// =====================================================
// OpportunityActivityReport slice (ADR-B4 v2 要件6/9)
// =====================================================
import type { StateCreator } from "zustand";
import type { AppState, OpportunityActivityReport } from "../_internal/types";
import { uid } from "../_internal/constants";
import { currentStage } from "../../utils/currentStage";
import { recomputeMilestonesFromReports } from "../../utils/reportMilestoneDates";
import type { BlockType } from "../_internal/types";
import { nextFreeSlot, resolveActivityTimes } from "../../utils/activityTime";

export const createOppActivitySlice: StateCreator<
  AppState,
  [],
  [],
  Pick<
    AppState,
    | "getOppActivityReport"
    | "getOppActivityReportsByOpportunity"
    | "addOppActivityReport"
    | "updateOppActivityReport"
    | "deleteOppActivityReport"
    | "syncOppReportToNippou"
    | "recordActivityFromBlock"
  >
> = (set, get) => ({
  getOppActivityReport: (opportunityId, reportDate, userId) => {
    return get().oppActivityReports.find(
      (r) =>
        r.opportunityId === opportunityId &&
        r.reportDate === reportDate &&
        r.userId === userId,
    );
  },

  getOppActivityReportsByOpportunity: (opportunityId) => {
    return get().oppActivityReports.filter(
      (r) => r.opportunityId === opportunityId,
    );
  },

  addOppActivityReport: (partial) => {
    const now = new Date().toISOString();
    const report: OpportunityActivityReport = {
      ...partial,
      id: uid(),
      createdAt: now,
      updatedAt: now,
    };
    const updated = [...get().oppActivityReports, report];
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(
        "nippou.oppActivityReports.v1",
        JSON.stringify(updated),
      );
    }
    set({ oppActivityReports: updated });
    return report;
  },

  updateOppActivityReport: (id, patch) => {
    const now = new Date().toISOString();
    const updated = get().oppActivityReports.map((r) =>
      r.id === id ? { ...r, ...patch, updatedAt: now } : r,
    );
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(
        "nippou.oppActivityReports.v1",
        JSON.stringify(updated),
      );
    }
    set({ oppActivityReports: updated });
  },

  recordActivityFromBlock: (params) => {
    const {
      opportunityId, userId, reportDate, blockType, title, memo,
      reachedMilestones, sourceReportId,
    } = params;
    const activityType: OpportunityActivityReport["activityType"] =
      blockType === "visit" ? "visit" : blockType === "phone" ? "phone" : "other";
    const existing = sourceReportId
      ? get().oppActivityReports.find((r) => r.id === sourceReportId)
      : undefined;
    if (existing) {
      const previous = {
        reportDate: existing.reportDate,
        reachedMilestones: existing.reachedMilestones,
      };
      // 報告本文（サマリ等）は報告側が正本。ブロックからは日付と節目だけ反映する
      get().updateOppActivityReport(existing.id, { reportDate, reachedMilestones });
      const result = get().syncOppReportToNippou(existing.id, { previous, skipBlock: true });
      return { reportId: existing.id, result };
    }
    const summary = (title?.trim() || memo?.trim() || "活動").slice(0, 200);
    const created = get().addOppActivityReport({
      opportunityId,
      userId,
      reportDate,
      activityType,
      summary,
      reachedMilestones,
    });
    const result = get().syncOppReportToNippou(created.id, { skipBlock: true });
    return { reportId: created.id, result };
  },

  deleteOppActivityReport: (id) => {
    const updated = get().oppActivityReports.filter((r) => r.id !== id);
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(
        "nippou.oppActivityReports.v1",
        JSON.stringify(updated),
      );
    }
    set({ oppActivityReports: updated });
  },

  // 要件9: 報告保存→日報 TimeBlock 自動生成/更新
  syncOppReportToNippou: (reportId, opts) => {
    const s = get();
    const oppReport = s.oppActivityReports.find((r) => r.id === reportId);
    if (!oppReport) return null;

    const {
      opportunityId,
      userId,
      reportDate,
      activityType,
      summary,
      nextAction,
    } = oppReport;
    const opp = s.opportunities.find((o) => o.id === opportunityId);

    // 日報を取得または作成
    let nippou = s.reports.find(
      (r) => r.userId === userId && r.date === reportDate,
    );
    if (!nippou) {
      nippou = get().createReport(userId, reportDate);
    }

    // 活動タイプ→ BlockTypeマッピング
    const blockTypeMap: Record<
      OpportunityActivityReport["activityType"],
      BlockType
    > = {
      visit: "visit",
      phone: "phone",
      web: "meeting",
      other: "meeting",
    };
    const blockType: BlockType = blockTypeMap[activityType];

    // title: "案件名 活動サマリ"
    const oppTitle = opp?.title ?? "商談内容";
    const title = `${oppTitle}: ${summary.slice(0, 40)}`;
    const memo = [summary, nextAction ? `次アクション: ${nextAction}` : ""]
      .filter(Boolean)
      .join("\n");

    // W6 Q1: 報告日を直したら旧日付の日報に残ったブロックを外す
    const previous = opts?.previous;
    if (!opts?.skipBlock && previous && previous.reportDate !== reportDate) {
      const oldNippou = get().reports.find(
        (r) => r.userId === userId && r.date === previous.reportDate,
      );
      const oldBlock = oldNippou?.blocks.find((b) => b.sourceReportId === reportId);
      if (oldNippou && oldBlock) get().deleteBlock(oldNippou.id, oldBlock.id);
    }

    // D-4 案A: 承認済みの日報にも足すが、「承認後に追記」の印を付ける（承認状態は変えない）
    const approvedAt = nippou.status === "confirmed" ? new Date().toISOString() : undefined;

    // W9: 活動に時刻があるか
    const resolvedTimes = resolveActivityTimes(oppReport.startTime, oppReport.endTime);
    const placed = {
      explicit: !!resolvedTimes.startTime,
      startTime: resolvedTimes.startTime ?? "09:00",
      endTime: resolvedTimes.endTime ?? "09:30",
    };

    // sourceReportId で既存ブロックを検索（二重生成防止）
    const existingBlock = nippou.blocks.find(
      (b) => b.sourceReportId === reportId,
    );

    if (opts?.skipBlock) {
      // W6 Q2: タイムラインの実績ブロックから来た報告は、ブロック側が正本（重複させない）
    } else if (existingBlock) {
      // 更新（W9: 時刻を入れた/変えた時だけブロックの時刻も更新。時刻なしの書き直しでは動かさない）
      get().updateBlock(nippou.id, existingBlock.id, {
        title,
        memo,
        opportunityId,
        type: blockType,
        ...(placed.explicit
          ? {
              startTime: placed.startTime,
              endTime: placed.endTime,
              timeUnspecified: false,
            }
          : {}),
        ...(approvedAt ? { appendedAfterApproval: approvedAt } : {}),
      });
    } else {
      // 新規追加（W9: 時刻ありならその時刻、なしなら実績列の最後のブロックの直後に30分。無ければ 09:00-09:30）
      get().addBlock(nippou.id, {
        reportId: nippou.id,
        type: blockType,
        startTime: placed.explicit ? placed.startTime : nextFreeSlot(nippou.blocks).startTime,
        endTime: placed.explicit ? placed.endTime : nextFreeSlot(nippou.blocks).endTime,
        timeUnspecified: !placed.explicit, // S4: 時刻なしは活動履歴では日付のみ表示
        title,
        memo,
        isPlanned: false,
        isActual: true,
        attachments: [],
        opportunityId,
        sourceReportId: reportId,
        ...(approvedAt ? { appendedAfterApproval: approvedAt } : {}),
      });
    }

    // H1: 案件の進捗（ステージ・日付・履歴・タスク・活動ブロック・次アクション・不備）を共通関数で反映
    if (!opp) return null;
    // W6 Q1: 活動が正本。節目の日付を全報告から数え直す（編集・チェック外しも反映）
    const fromStage = currentStage(opp);
    const oppReports = get().oppActivityReports.filter((r) => r.opportunityId === opportunityId);
    const nextMilestones = recomputeMilestonesFromReports(opp.milestones, oppReports, previous);
    let productsChanged = false;
    const nextProducts = (opp.proposalProducts ?? []).map((p) => {
      if (p.stage === "lost" || p.milestones == null) return p;
      const pm = recomputeMilestonesFromReports(p.milestones, oppReports, previous);
      if (JSON.stringify(pm) === JSON.stringify(p.milestones)) return p;
      productsChanged = true;
      return { ...p, milestones: pm };
    });
    if (productsChanged || JSON.stringify(nextMilestones) !== JSON.stringify(opp.milestones ?? {})) {
      get().updateOpportunity(opportunityId, {
        milestones: nextMilestones,
        ...(productsChanged ? { proposalProducts: nextProducts } : {}),
      });
    }
    const isLatestReport = !get().oppActivityReports.some(
      (r) => r.opportunityId === opportunityId && r.id !== reportId && r.reportDate > reportDate,
    );
    return get().applyOpportunityProgress(
      opportunityId,
      {
        source: "activity_report",
        date: reportDate,
        userId,
        reachedMilestones: oppReport.reachedMilestones,
        confidence: oppReport.confidence,
        nextAction: oppReport.nextAction,
        nextActionDate: oppReport.nextActionDate,
        deficiencyNote: oppReport.deficiencyNote,
        sourceReportId: reportId,
        note: summary.slice(0, 80),
        fromStage,
      },
      { isLatestReport },
    );
  },
});
