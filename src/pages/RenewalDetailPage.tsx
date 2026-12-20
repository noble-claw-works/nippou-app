// =====================================================
// RenewalDetailPage — 更新案件詳細
// アンケート入力（renewal2〜4）+ 留意事項 + タスク + 対応履歴タイムライン
// 全幅レイアウト (DESIGN_GUIDE.md 全幅原則準拠)
// =====================================================
import { useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Clock, CheckSquare } from "lucide-react";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { useShallow } from "zustand/shallow";
import { useAppStore } from "../store";
import type { RenewalCase, RenewalSurvey } from "../types";
import { canMarkRenewed } from "../utils/renewalYoY";
import { ConsultTab } from "./RenewalDetailPage/ConsultTab";
import { RoadmapTab } from "./RenewalDetailPage/RoadmapTab";
import { RiderTab } from "./RenewalDetailPage/RiderTab";
import { PairMtgTab } from "./RenewalDetailPage/PairMtgTab";
import { PolicyCollectTab } from "./RenewalDetailPage/PolicyCollectTab";
import { NotesSection } from "./RenewalDetailPage/NotesSection";
import { TasksSection } from "./RenewalDetailPage/TasksSection";
import { RenewalTimeline } from "./RenewalDetailPage/RenewalTimeline";
import { RenewalDetailHeader } from "./RenewalDetailPage/RenewalDetailHeader";
import { useRenewalCarousel } from "./RenewalDetailPage/useRenewalCarousel";
import type { Tab } from "./RenewalDetailPage/renewalTabs";

export function RenewalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    renewalCases,
    users,
    saveRenewalSurvey,
    commitRenewalSurvey,
    addRenewalNote,
    changeRenewalStatus,
    addRenewalTask,
    toggleRenewalTaskDone,
    removeRenewalTask,
    currentUserId,
    currentRole,
    getRenewalCases,
  } = useAppStore(
    useShallow((s) => ({
      renewalCases: s.renewalCases,
      users: s.users,
      saveRenewalSurvey: s.saveRenewalSurvey,
      commitRenewalSurvey: s.commitRenewalSurvey,
      addRenewalNote: s.addRenewalNote,
      changeRenewalStatus: s.changeRenewalStatus,
      addRenewalTask: s.addRenewalTask,
      toggleRenewalTaskDone: s.toggleRenewalTaskDone,
      removeRenewalTask: s.removeRenewalTask,
      currentUserId: s.currentUserId,
      currentRole: s.currentRole,
      getRenewalCases: s.getRenewalCases,
    })),
  );

  const rc = id ? renewalCases.find((c) => c.id === id) : undefined;
  const [tab, setTab] = useState<Tab>("consult");

  // 算出値（満期日 - FC日 / 満期日 - 更改日）
  const daysToMaturity = rc
    ? differenceInCalendarDays(parseISO(rc.maturityDate), new Date())
    : null;

  const daysFcToMaturity = rc?.survey.consult?.firstContactDate
    ? differenceInCalendarDays(
        parseISO(rc.maturityDate),
        parseISO(rc.survey.consult.firstContactDate),
      )
    : null;

  const daysProcToMaturity = rc?.survey.consult?.procedureDate
    ? differenceInCalendarDays(
        parseISO(rc.maturityDate),
        parseISO(rc.survey.consult.procedureDate),
      )
    : null;

  const ownerUser = rc ? users.find((u) => u.id === rc.ownerUserId) : undefined;

  const handleSurveyChange = useCallback(
    (patch: Partial<RenewalSurvey>) => {
      if (!id) return;
      saveRenewalSurvey(id, patch);
    },
    [id, saveRenewalSurvey],
  );

  const handleSurveyCommit = useCallback(
    (logBody?: string) => {
      if (!id) return;
      commitRenewalSurvey(id, logBody);
    },
    [id, commitRenewalSurvey],
  );

  const {
    orderedIds,
    currentIndex,
    hasPrev,
    hasNext,
    goPrev,
    goNext,
    onTouchStart,
    onTouchEnd,
  } = useRenewalCarousel({
    id,
    navigate,
    currentRole,
    currentUserId,
    getRenewalCases,
  });

  if (!rc) {
    return (
      <div className="p-8 text-center text-gray-500">
        <p>更新案件が見つかりません</p>
        <button
          onClick={() => navigate("/renewals")}
          className="mt-2 text-blue-500 hover:underline text-sm"
        >
          一覧に戻る
        </button>
      </div>
    );
  }

  const handleStatusChange = (next: RenewalCase["status"]) => {
    if (!id) return;
    // Q6: 更改済は更改保険料が必須（空なら前年保険料を自動入力）
    if (next === "renewed" && !canMarkRenewed(rc)) {
      window.alert(
        "更改保険料が未入力です。事前調査で更改保険料を入力してから「更改済」にしてください。",
      );
      return;
    }
    changeRenewalStatus(id, next, currentUserId);
  };

  return (
    <div
      className="w-full min-h-full"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* ── ページヘッダー ───────────────────────── */}
      <RenewalDetailHeader
        rc={rc}
        ownerUser={ownerUser}
        tab={tab}
        onTabChange={setTab}
        onBack={() => navigate("/renewals")}
        onStatusChange={handleStatusChange}
        goPrev={goPrev}
        goNext={goNext}
        hasPrev={hasPrev}
        hasNext={hasNext}
        currentIndex={currentIndex}
        total={orderedIds.length}
        daysToMaturity={daysToMaturity}
        daysFcToMaturity={daysFcToMaturity}
        daysProcToMaturity={daysProcToMaturity}
      />

      {/* ── メインコンテンツ 3列レイアウト ─────── */}
      <div className="flex min-h-[calc(100vh-180px)]">
        {/* ─── 左本文カラム ─── */}
        <div className="flex-1 min-w-0 p-6 space-y-6 overflow-y-auto">
          {/* アンケートタブ */}
          {tab === "consult" && (
            <ConsultTab
              rc={rc}
              onSurveyChange={handleSurveyChange}
              onCommit={handleSurveyCommit}
              users={users}
            />
          )}
          {tab === "roadmap" && (
            <RoadmapTab
              rc={rc}
              onSurveyChange={handleSurveyChange}
              onCommit={handleSurveyCommit}
            />
          )}
          {tab === "rider" && (
            <RiderTab
              rc={rc}
              onSurveyChange={handleSurveyChange}
              onCommit={handleSurveyCommit}
            />
          )}
          {tab === "pairmtg" && (
            <PairMtgTab
              rc={rc}
              onSurveyChange={handleSurveyChange}
              onCommit={handleSurveyCommit}
            />
          )}
          {tab === "policycollect" && (
            <PolicyCollectTab
              rc={rc}
              onSurveyChange={handleSurveyChange}
              onCommit={handleSurveyCommit}
            />
          )}

          {/* 留意事項（常時表示） */}
          {id && (
            <NotesSection
              rc={rc}
              onAddNote={(body) => addRenewalNote(id, body, currentUserId)}
            />
          )}

          {/* モバイル: タスク (lg未満) */}
          {id && (
            <div className="lg:hidden">
              <TasksSection
                rc={rc}
                onAddTask={(task) => addRenewalTask(id, task)}
                onToggleDone={(taskId, done) =>
                  toggleRenewalTaskDone(id, taskId, done)
                }
                onRemoveTask={(taskId) => removeRenewalTask(id, taskId)}
              />
            </div>
          )}

          {/* モバイル: 対応履歴 (lg未満) */}
          <aside className="lg:hidden border border-gray-200 bg-gray-50/50 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              対応履歴
            </h3>
            <RenewalTimeline logs={rc.activityLog} users={users} />
          </aside>
        </div>

        {/* ─── 中央タスク列 (lg以上) ─── */}
        <aside className="hidden lg:flex lg:flex-col w-72 shrink-0 border-l border-gray-200 bg-white overflow-y-auto min-h-0">
          <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3">
            <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-blue-500" />
              タスク
              {(rc.tasks ?? []).length > 0 && (
                <span className="text-xs text-gray-400">
                  {(rc.tasks ?? []).filter((t) => t.done).length}/
                  {(rc.tasks ?? []).length}
                </span>
              )}
            </h2>
          </div>
          <div className="flex-1 px-4 py-3">
            {id && (
              <TasksSection
                rc={rc}
                onAddTask={(task) => addRenewalTask(id, task)}
                onToggleDone={(taskId, done) =>
                  toggleRenewalTaskDone(id, taskId, done)
                }
                onRemoveTask={(taskId) => removeRenewalTask(id, taskId)}
              />
            )}
          </div>
        </aside>

        {/* ─── 右対応履歴列 (lg以上) ─── */}
        <aside className="hidden lg:flex lg:flex-col w-80 shrink-0 border-l border-gray-200 bg-gray-50/50 overflow-y-auto min-h-0">
          <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              対応履歴
            </h3>
          </div>
          <div className="flex-1 px-4 py-3">
            <RenewalTimeline logs={rc.activityLog} users={users} />
          </div>
        </aside>
      </div>
    </div>
  );
}

export type { Tab };
