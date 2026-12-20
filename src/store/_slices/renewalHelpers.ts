// =====================================================
// renewalHelpers — renewalSlice の純関数・永続化ヘルパ
// =====================================================
import type { AppState, RenewalCase, RenewalSurvey } from "../_internal/types";
import { uid } from "../_internal/constants";
import type { RenewalLogKind, RenewalActivityLog } from "../../types/renewal";

const STORAGE_KEY = "nippou.renewalCases.v1";

export function persistRenewalCases(cases: RenewalCase[]): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
    }
  } catch {
    /* ignore */
  }
}

export function makeRenewalLog(
  kind: RenewalLogKind,
  body: string,
  userId: string,
): RenewalActivityLog {
  return {
    id: uid(),
    kind,
    body,
    byUserId: userId,
    at: new Date().toISOString(),
  };
}

/** ロール別フィルタ + maturityDate 昇順 */
export function selectRenewalCases(
  state: Pick<AppState, "renewalCases" | "users">,
  opts?: { role?: string; userId?: string },
): RenewalCase[] {
  let cases = [...state.renewalCases];

  if (opts?.role && opts?.userId) {
    const { role, userId } = opts;
    if (role === "general") {
      cases = cases.filter((rc) => rc.ownerUserId === userId);
    } else if (role === "manager") {
      const myTeamUserIds = state.users
        .filter((u) =>
          u.teamIds.some((tid) =>
            state.users.find((m) => m.id === userId)?.teamIds.includes(tid),
          ),
        )
        .map((u) => u.id);
      cases = cases.filter(
        (rc) =>
          myTeamUserIds.includes(rc.ownerUserId) || rc.ownerUserId === userId,
      );
    }
    // executive/admin: 全件
  }

  return cases.sort((a, b) => a.maturityDate.localeCompare(b.maturityDate));
}

/** survey の deep-merge（updatedAt 付与） */
export function mergeRenewalSurvey(
  survey: RenewalSurvey,
  patch: Partial<RenewalSurvey>,
  now: string,
): RenewalSurvey {
  return {
    ...survey,
    ...patch,
    consult:
      patch.consult !== undefined
        ? { ...survey.consult, ...patch.consult }
        : survey.consult,
    roadmap:
      patch.roadmap !== undefined
        ? { ...survey.roadmap, ...patch.roadmap }
        : survey.roadmap,
    rider:
      patch.rider !== undefined
        ? { ...survey.rider, ...patch.rider }
        : survey.rider,
    pairMtg:
      patch.pairMtg !== undefined
        ? { ...survey.pairMtg, ...patch.pairMtg }
        : survey.pairMtg,
    policyCollect:
      patch.policyCollect !== undefined
        ? { ...survey.policyCollect, ...patch.policyCollect }
        : survey.policyCollect,
    updatedAt: now,
  };
}
