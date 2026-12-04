// =====================================================
// OpportunityReportModal — 案件詳細の上に重ねて開く「活動を記録」モーダル（W8）
// フォーム・検証・保存は OpportunityReportPage と同じ useOpportunityReportEditor / ReportForm
// 開閉の状態は親（案件詳細）が URL クエリ ?record=new|<reportId> で持つ
// =====================================================
import { useEffect, useId, useRef } from "react";
import { Save, X } from "lucide-react";
import { ReportForm } from "../../pages/opportunityReport/ReportForm";
import {
  useOpportunityReportEditor,
  SAME_DAY_NOTICE,
} from "./useOpportunityReportEditor";
import { ReportAutoSyncNote } from "./ReportAutoSyncNote";

interface Props {
  opportunityId: string;
  /** 編集する報告 id。新規は undefined */
  reportId?: string;
  /** 閉じる（親が URL から record を外す） */
  onClose: () => void;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** 入れ子の dialog（離脱確認など）配下の要素を除いた、このモーダル自身のフォーカス可能要素 */
function ownFocusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.closest('[role="dialog"]') === root,
  );
}

export function OpportunityReportModal({
  opportunityId,
  reportId,
  onClose,
}: Props) {
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const {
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
  } = useOpportunityReportEditor({ opportunityId, reportId, onClose });

  const requestLeaveRef = useRef(requestLeave);
  useEffect(() => {
    requestLeaveRef.current = requestLeave;
  });

  // フォーカス: 開いたら先頭の入力へ / 閉じたら開いた要素（無ければ「活動を記録」ボタン）へ戻す
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const first = bodyRef.current?.querySelector<HTMLElement>(
      "input:not([disabled]):not([type='hidden']), select:not([disabled]), textarea:not([disabled]), button:not([disabled])",
    );
    first?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
      let target: HTMLElement | null =
        opener && opener !== document.body && opener.isConnected ? opener : null;
      if (!target) {
        const triggers = Array.from(
          document.querySelectorAll<HTMLElement>(
            "[data-record-activity-trigger]",
          ),
        );
        target = triggers.find((t) => t.offsetParent !== null) ?? triggers[0] ?? null;
      }
      target?.focus();
    };
  }, []);

  // Esc で閉じる（離脱確認など入れ子の dialog が開いている間はそちらに任せる）+ Tab の閉じ込め
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const root = rootRef.current;
      if (!root) return;
      const nested = root.querySelector('[role="dialog"]');
      if (e.key === "Escape") {
        if (nested) return;
        e.preventDefault();
        requestLeaveRef.current();
        return;
      }
      if (e.key !== "Tab" || nested) return;
      const items = ownFocusables(root);
      if (items.length === 0) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (!active || !root.contains(active)) {
        e.preventDefault();
        firstEl.focus();
      } else if (e.shiftKey && active === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && active === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!opp) return null;
  const heading = targetReport ? "商談活動報告（編集）" : "活動を記録";

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="record-activity-modal"
      className="fixed inset-0 z-50 flex items-stretch justify-center sm:items-center sm:p-4"
    >
      <div
        className="absolute inset-0 bg-black/40"
        data-testid="record-activity-backdrop"
        onClick={requestLeave}
      />
      <div className="relative flex h-full w-full flex-col bg-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-2xl sm:rounded-2xl">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-4 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-gray-900">
              {heading}
            </h2>
            <p className="truncate text-sm text-gray-500">{opp.title}</p>
            {targetReport && !editingReport && (
              <p
                className="mt-1 text-xs text-amber-700"
                data-testid="same-day-report-notice"
              >
                {SAME_DAY_NOTICE}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={requestLeave}
            aria-label="閉じる"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div
          ref={bodyRef}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-gray-50 px-4 py-4 sm:px-6"
        >
          <ReportForm
            form={form}
            setField={setField}
            toggleMilestone={toggleMilestone}
          />
          <ReportAutoSyncNote reportDate={form.reportDate} />
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-gray-200 bg-white px-4 py-3 sm:px-6 sm:rounded-b-2xl">
          <button
            type="button"
            onClick={requestLeave}
            className="min-h-[44px] rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-blue-300"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? "保存中…" : "報告を保存して日報に反映"}
          </button>
        </div>
      </div>
      {dialogs}
    </div>
  );
}
