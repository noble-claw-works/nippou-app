// =====================================================
// renewalSlice — 更新案件 (RenewalCase) CRUD
// localStorage: nippou.renewalCases.v1
// =====================================================
import type { StateCreator } from "zustand";
import type { AppState, Task } from "../_internal/types";
import { uid } from "../_internal/constants";
import type { RenewalNote } from "../../types/renewal";
import {
  persistRenewalCases,
  makeRenewalLog,
  selectRenewalCases,
  mergeRenewalSurvey,
} from "./renewalHelpers";

import { RENEWAL_STATUS_LABEL } from "../../utils/renewalLabels";
import {
  canMarkRenewed,
  withDefaultRenewedPremium,
} from "../../utils/renewalYoY";

export const createRenewalSlice: StateCreator<
  AppState,
  [],
  [],
  Pick<
    AppState,
    | "getRenewalCases"
    | "getRenewalCaseById"
    | "saveRenewalSurvey"
    | "commitRenewalSurvey"
    | "addRenewalNote"
    | "addRenewalLog"
    | "changeRenewalStatus"
    | "addRenewalTask"
    | "updateRenewalTask"
    | "toggleRenewalTaskDone"
    | "removeRenewalTask"
    | "importRenewalCases"
    | "saveRoadmapAnswers"
  >
> = (set, get) => ({
  getRenewalCases: (opts) => selectRenewalCases(get(), opts),

  getRenewalCaseById: (id) => {
    return get().renewalCases.find((rc) => rc.id === id);
  },

  // フィールド変更ごとの中間保存（activityLog push なし）
  saveRenewalSurvey: (id, patch) => {
    const state = get();
    const now = new Date().toISOString();

    const updated = state.renewalCases.map((rc) => {
      if (rc.id !== id) return rc;

      const mergedSurvey = mergeRenewalSurvey(rc.survey, patch, now);

      // consult.renewalMethod と method を同期
      const newMethod = mergedSurvey.consult?.renewalMethod ?? rc.method;

      return {
        ...rc,
        method: newMethod,
        survey: mergedSurvey,
        // ← activityLog push なし（commitRenewalSurvey が担う）
        updatedAt: now,
      };
    });

    set({ renewalCases: updated });
    persistRenewalCases(updated);
  },

  // 「保存」ボタン確定時に1回だけ activityLog push
  commitRenewalSurvey: (id, logBody) => {
    const state = get();
    const userId = state.currentUserId;
    const now = new Date().toISOString();
    const body = logBody ?? "アンケートを保存しました";

    const updated = state.renewalCases.map((rc) => {
      if (rc.id !== id) return rc;
      return {
        ...rc,
        activityLog: [
          ...rc.activityLog,
          makeRenewalLog("survey_saved", body, userId),
        ],
        updatedAt: now,
      };
    });

    set({ renewalCases: updated });
    persistRenewalCases(updated);
  },

  addRenewalNote: (id, body, userId) => {
    const state = get();
    const effectiveUserId = userId ?? state.currentUserId;
    const now = new Date().toISOString();

    const note: RenewalNote = {
      id: uid(),
      body,
      byUserId: effectiveUserId,
      at: now,
    };

    const updated = state.renewalCases.map((rc) => {
      if (rc.id !== id) return rc;
      return {
        ...rc,
        notes: [...rc.notes, note],
        activityLog: [
          ...rc.activityLog,
          makeRenewalLog(
            "note",
            `留意事項を追記しました: ${body.slice(0, 30)}${body.length > 30 ? "…" : ""}`,
            effectiveUserId,
          ),
        ],
        updatedAt: now,
      };
    });

    set({ renewalCases: updated });
    persistRenewalCases(updated);
  },

  addRenewalLog: (id, entry, userId) => {
    const state = get();
    const effectiveUserId = userId ?? state.currentUserId;
    const now = new Date().toISOString();

    const updated = state.renewalCases.map((rc) => {
      if (rc.id !== id) return rc;
      return {
        ...rc,
        activityLog: [
          ...rc.activityLog,
          makeRenewalLog(entry.kind, entry.body, effectiveUserId),
        ],
        updatedAt: now,
      };
    });

    set({ renewalCases: updated });
    persistRenewalCases(updated);
  },

  changeRenewalStatus: (id, status, userId) => {
    const state = get();
    const effectiveUserId = userId ?? state.currentUserId;
    const now = new Date().toISOString();

    const target = state.renewalCases.find((rc) => rc.id === id);
    // Q6: 更改済は更改保険料が必須（既定=前年保険料）。金額が一切無ければ変更しない
    if (target && status === "renewed" && !canMarkRenewed(target)) return;

    const updated = state.renewalCases.map((rc) => {
      if (rc.id !== id) return rc;
      const fromLabel = RENEWAL_STATUS_LABEL[rc.status];
      const toLabel = RENEWAL_STATUS_LABEL[status];
      return {
        ...rc,
        status,
        survey:
          status === "renewed" ? withDefaultRenewedPremium(rc, now) : rc.survey,
        activityLog: [
          ...rc.activityLog,
          makeRenewalLog(
            "status_change",
            `ステータスを変更しました: ${fromLabel}→${toLabel}`,
            effectiveUserId,
          ),
        ],
        updatedAt: now,
      };
    });

    set({ renewalCases: updated });
    persistRenewalCases(updated);
  },

  addRenewalTask: (id, task) => {
    const state = get();
    const userId = state.currentUserId;
    const now = new Date().toISOString();

    const newTask: Task = {
      ...task,
      id: uid(),
      scope: "renewal" as const,
      createdAt: now,
    };

    const updated = state.renewalCases.map((rc) => {
      if (rc.id !== id) return rc;
      return {
        ...rc,
        tasks: [...rc.tasks, newTask],
        activityLog: [
          ...rc.activityLog,
          makeRenewalLog(
            "task",
            `タスクを追加しました: ${newTask.title}`,
            userId,
          ),
        ],
        updatedAt: now,
      };
    });

    set({ renewalCases: updated });
    persistRenewalCases(updated);
  },

  updateRenewalTask: (id, taskId, patch) => {
    const state = get();
    const now = new Date().toISOString();

    const updated = state.renewalCases.map((rc) => {
      if (rc.id !== id) return rc;
      return {
        ...rc,
        tasks: rc.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
        updatedAt: now,
      };
    });

    set({ renewalCases: updated });
    persistRenewalCases(updated);
  },

  toggleRenewalTaskDone: (id, taskId, done, today) => {
    const state = get();
    const userId = state.currentUserId;
    const now = new Date().toISOString();
    const todayStr = today ?? now.slice(0, 10);

    const updated = state.renewalCases.map((rc) => {
      if (rc.id !== id) return rc;
      return {
        ...rc,
        tasks: rc.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            done,
            doneDate: done ? todayStr : undefined,
            doneBy: done ? userId : undefined,
          };
        }),
        updatedAt: now,
      };
    });

    set({ renewalCases: updated });
    persistRenewalCases(updated);
  },

  removeRenewalTask: (id, taskId) => {
    const state = get();
    const now = new Date().toISOString();

    const updated = state.renewalCases.map((rc) => {
      if (rc.id !== id) return rc;
      return {
        ...rc,
        tasks: rc.tasks.filter((t) => t.id !== taskId),
        updatedAt: now,
      };
    });

    set({ renewalCases: updated });
    persistRenewalCases(updated);
  },

  // ── Doc5 ロードマップ回答保存（§2.5 / PC-6 宣言。実体は M6 で実装）──
  // TODO(M6): 回答時点の最新テンプレ版をスナップショットして roadmapVersions に push。
  //           version 不変・追記型。activityLog へ "survey_saved" 記録を追加する。
  saveRoadmapAnswers: (caseId, answers, meta) => {
    const state = get();
    const now = new Date().toISOString();
    const current = state.getCurrentRoadmapTemplate?.();
    const templateVersion = current?.version ?? 1;
    const userId = meta?.userId ?? state.currentUserId;

    const updated = state.renewalCases.map((rc) => {
      if (rc.id !== caseId) return rc;
      const newVersion = {
        templateVersion,
        answers,
        inputDate: meta?.inputDate,
        gender: meta?.gender,
        ageBand: meta?.ageBand,
        answeredByUserId: userId,
        answeredAt: now,
      };
      return {
        ...rc,
        roadmapVersions: [...(rc.roadmapVersions ?? []), newVersion],
        activityLog: [
          ...rc.activityLog,
          makeRenewalLog(
            "survey_saved",
            "ロードマップ回答を保存しました",
            userId,
          ),
        ],
        updatedAt: now,
      };
    });

    set({ renewalCases: updated });
    persistRenewalCases(updated);
  },

  importRenewalCases: (newCases) => {
    const state = get();
    // 重複防止: 既存に同じ id があればスキップ
    const existingIds = new Set(state.renewalCases.map((rc) => rc.id));
    const toAdd = newCases.filter((rc) => !existingIds.has(rc.id));
    if (toAdd.length === 0) return;
    const updated = [...state.renewalCases, ...toAdd];
    set({ renewalCases: updated });
    persistRenewalCases(updated);
  },
});
