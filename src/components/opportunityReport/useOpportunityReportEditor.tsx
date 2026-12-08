// =====================================================
// useOpportunityReportEditor — 商談活動報告フォームの状態・検証・保存（ページ版とモーダル版で共用）
// 旧 OpportunityReportPage にあったロジックをそのまま切り出したもの（挙動不変）
// =====================================================
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "../../store";
import type { OpportunityActivityReport } from "../../types";
import {
  defaultReportDate,
  initForm,
  milestoneCheckWarning,
} from "../../pages/opportunityReport/helpers";
import { MILESTONE_ITEMS } from "../../pages/opportunityReport/constants";
import type { FormState } from "../../pages/opportunityReport/types";
import { useLeaveGuard } from "../../pages/NewOpportunityPage/useLeaveGuard";
import {
  resolveActivityTimes,
  validateActivityTimes,
} from "../../utils/activityTime";
import { STAGE_META } from "../opportunity/stageMeta";
import { ConfirmDialog } from "../ui/ConfirmDialog";

type MilestoneKey = keyof NonNullable<
  OpportunityActivityReport["reachedMilestones"]
>;

export interface UseOpportunityReportEditorOptions {
  opportunityId: string | undefined;
  /** 指定時はその報告を編集。無ければ既定日の自分の報告（あれば上書き編集） */
  reportId?: string;
  /**
   * 閉じる／破棄して戻る／保存後の遷移先。
   * 未指定（ページ版）: 戻る=ブラウザ履歴で一つ前、保存後=案件詳細へ遷移。
   * 指定（モーダル版）: いずれも onClose で閉じる。
   */
  onClose?: () => void;
}

export function useOpportunityReportEditor({
  opportunityId,
  reportId,
  onClose,
}: UseOpportunityReportEditorOptions) {
  const navigate = useNavigate();
  const today = format(new Date(), "yyyy-MM-dd");

  const {
    opportunities,
    currentUserId,
    oppActivityReports,
    getOppActivityReport,
    addOppActivityReport,
    updateOppActivityReport,
    syncOppReportToNippou,
    addToast,
  } = useAppStore(
    useShallow((s) => ({
      opportunities: s.opportunities,
      currentUserId: s.currentUserId,
      oppActivityReports: s.oppActivityReports,
      getOppActivityReport: s.getOppActivityReport,
      addOppActivityReport: s.addOppActivityReport,
      updateOppActivityReport: s.updateOppActivityReport,
      syncOppReportToNippou: s.syncOppReportToNippou,
      addToast: s.addToast,
    })),
  );

  const opp = opportunities.find((o) => o.id === opportunityId);
  // W6 ③: 報告日の既定 = 次回アポ日が今日以前ならその日、なければ今日
  const initialDate = defaultReportDate(opp, today);
  // W6 A: reportId 指定時はその報告を編集。無ければ既定日の自分の報告（あれば上書き編集）
  const editingReport = reportId
    ? oppActivityReports.find(
        (r) => r.id === reportId && r.opportunityId === opportunityId,
      )
    : undefined;
  const existingReport =
    editingReport ??
    (opportunityId && !reportId
      ? getOppActivityReport(opportunityId, initialDate, currentUserId)
      : undefined);

  const [form, setForm] = useState<FormState>(() =>
    initForm(initialDate, existingReport),
  );
  // W6g: 見出しと「同じ日の記録」案内は、いま選んでいる報告日で判定する（保存先の判定と同じ）
  const targetReport =
    editingReport ??
    (opportunityId && form.reportDate
      ? getOppActivityReport(opportunityId, form.reportDate, currentUserId)
      : undefined);
  const initialFormRef = useRef(form);
  const savedRef = useRef(false);
  const [saving, setSaving] = useState(false);

  // W6 A: 離脱確認を他フォーム（新規案件）と揃える
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [leaveTarget, setLeaveTarget] = useState<string | null>(null);
  const hasUnsaved = () =>
    !savedRef.current &&
    JSON.stringify(form) !== JSON.stringify(initialFormRef.current);
  const guard = useLeaveGuard(hasUnsaved, (to) => {
    setLeaveTarget(to);
    setLeaveConfirmOpen(true);
  });
  /** 入力を残さず閉じる（履歴の積み直しを考慮） */
  const leaveWithoutTarget = () => {
    if (onClose) guard.leaveTo(onClose);
    else guard.goBack();
  };
  const requestLeave = () => {
    if (hasUnsaved()) {
      setLeaveTarget(null);
      setLeaveConfirmOpen(true);
    } else leaveWithoutTarget();
  };

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const [pendingMilestone, setPendingMilestone] = useState<{
    key: MilestoneKey;
    message: string;
  } | null>(null);

  const applyMilestone = (key: MilestoneKey) => {
    setForm((prev) => ({
      ...prev,
      reachedMilestones: {
        ...prev.reachedMilestones,
        [key]: !prev.reachedMilestones[key],
      },
    }));
  };

  // H3: 到達済み／現ステージより後ろの局面をチェックする時は確認を挟む（外す操作は即時）
  const toggleMilestone = (key: MilestoneKey) => {
    if (!form.reachedMilestones[key] && opp) {
      const label = MILESTONE_ITEMS.find((m) => m.key === key)?.label ?? key;
      const message = milestoneCheckWarning(key, opp, label);
      if (message) {
        setPendingMilestone({ key, message });
        return;
      }
    }
    applyMilestone(key);
  };

  const handleSave = () => {
    if (!form.summary.trim()) {
      addToast({ type: "error", message: "活動サマリを入力してください" });
      return;
    }
    const timeError = validateActivityTimes(form.startTime, form.endTime);
    if (timeError) {
      addToast({ type: "error", message: timeError });
      return;
    }
    setSaving(true);
    const times = resolveActivityTimes(form.startTime, form.endTime);

    const reportData = {
      startTime: times.startTime,
      endTime: times.endTime,
      opportunityId: opportunityId!,
      userId: currentUserId,
      reportDate: form.reportDate,
      activityType: form.activityType,
      summary: form.summary.trim(),
      proposalDetail: form.proposalDetail.trim() || undefined,
      nextAction: form.nextAction.trim() || undefined,
      nextActionDate: form.nextActionDate || undefined,
      collected: form.collected || undefined,
      confidence: form.confidence,
      deficiencyNote: form.deficiencyNote.trim() || undefined,
      reachedMilestones: Object.values(form.reachedMilestones).some(Boolean)
        ? form.reachedMilestones
        : undefined,
    };

    const existing =
      editingReport ??
      getOppActivityReport(opportunityId!, form.reportDate, currentUserId);
    let savedId: string;
    // W6 Q1: 編集前の日付・節目。由来の日付を付け替え/消去するために渡す
    const previous = existing
      ? {
          reportDate: existing.reportDate,
          reachedMilestones: existing.reachedMilestones,
        }
      : undefined;
    if (existing) {
      updateOppActivityReport(existing.id, {
        ...reportData,
        // 他の担当者の報告を直す時は担当者を書き換えない
        userId: existing.userId,
        reachedMilestones: reportData.reachedMilestones ?? {},
      });
      savedId = existing.id;
    } else {
      const created = addOppActivityReport(reportData);
      savedId = created.id;
    }

    const result = syncOppReportToNippou(savedId, { previous });
    setSaving(false);
    const stageLabel = result?.stageChange
      ? STAGE_META[result.stageChange.to]?.label ?? result.stageChange.to
      : null;
    addToast({
      type: "success",
      message: stageLabel
        ? `報告を保存し、案件を「${stageLabel}」に進めました。日報にも反映しました`
        : "報告を保存しました。日報にも反映しました（ステージの変更はありません）",
    });
    savedRef.current = true;
    guard.leaveTo(
      onClose ?? (() => navigate(`/opportunities/${opportunityId}`)),
    );
  };

  // 離脱確認・節目確認の ConfirmDialog 2 種（ページ版・モーダル版で同一）
  const dialogs: ReactNode = (
    <>
      <ConfirmDialog
        open={leaveConfirmOpen}
        title="入力を破棄しますか？"
        message="入力中の内容は保存されません"
        confirmLabel="破棄して戻る"
        confirmVariant="danger"
        onConfirm={() => {
          setLeaveConfirmOpen(false);
          if (leaveTarget) {
            const to = leaveTarget;
            guard.leaveTo(() => navigate(to));
          } else leaveWithoutTarget();
        }}
        onClose={() => setLeaveConfirmOpen(false)}
      />

      <ConfirmDialog
        open={!!pendingMilestone}
        title="局面到達の確認"
        message={pendingMilestone?.message ?? ""}
        confirmLabel="チェックする"
        confirmVariant="primary"
        onConfirm={() => {
          if (pendingMilestone) applyMilestone(pendingMilestone.key);
          setPendingMilestone(null);
        }}
        onClose={() => setPendingMilestone(null)}
      />
    </>
  );

  return {
    opp,
    form,
    setField,
    toggleMilestone,
    targetReport,
    editingReport,
    saving,
    handleSave,
    requestLeave,
    dialogs,
    oppActivityReports,
  };
}

/** 保存先が既存の同日記録である旨の案内（ページ版・モーダル版共通） */
export const SAME_DAY_NOTICE =
  "この日の記録がすでにあります。保存すると、この記録を書き直します（記録は増えません）";
