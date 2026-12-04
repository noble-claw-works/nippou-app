// =====================================================
// OpportunityReportPage — 商談活動報告入力ページ
// ADR-B4 v2 要件6 + 要件9
// /opportunities/:id/report（新規） /opportunities/:id/reports/:reportId（既存の報告を編集・W6）
// W8: 保存ロジックは components/opportunityReport/useOpportunityReportEditor に切り出し済み
//     （案件詳細のモーダル版 OpportunityReportModal と共用）。このページは通知・日報などからのリンク用に残す
// =====================================================
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { ReportForm } from "./opportunityReport/ReportForm";
import { PastReportsList } from "./opportunityReport/PastReportsList";
import {
  useOpportunityReportEditor,
  SAME_DAY_NOTICE,
} from "../components/opportunityReport/useOpportunityReportEditor";
import { ReportAutoSyncNote } from "../components/opportunityReport/ReportAutoSyncNote";

export function OpportunityReportPage() {
  const { id: opportunityId, reportId } = useParams<{
    id: string;
    reportId?: string;
  }>();
  const navigate = useNavigate();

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
    oppActivityReports,
  } = useOpportunityReportEditor({ opportunityId, reportId });

  if (!opp || !opportunityId) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <button
          onClick={() => navigate("/opportunities")}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          案件一覧へ
        </button>
        <div className="text-center py-12 text-gray-500">
          案件が見つかりません
        </div>
      </div>
    );
  }

  const pastReports = oppActivityReports
    .filter((r) => r.opportunityId === opportunityId)
    .sort((a, b) => b.reportDate.localeCompare(a.reportDate))
    .slice(0, 5);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={requestLeave}
          className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
          aria-label="戻る"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">
            {targetReport ? "商談活動報告（編集）" : "活動を記録"}
          </p>
          <h1 className="text-lg font-semibold text-gray-900 leading-tight">
            {opp.title}
          </h1>
          {targetReport && !editingReport && (
            <p
              className="mt-1 text-xs text-amber-700"
              data-testid="same-day-report-notice"
            >
              {SAME_DAY_NOTICE}
            </p>
          )}
        </div>
      </div>

      {dialogs}

      <ReportForm
        form={form}
        setField={setField}
        toggleMilestone={toggleMilestone}
      />

      <ReportAutoSyncNote reportDate={form.reportDate} />

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium py-3 rounded-xl transition-colors"
      >
        <Save className="w-4 h-4" />
        {saving ? "保存中…" : "報告を保存して日報に反映"}
      </button>

      <PastReportsList reports={pastReports} />
    </div>
  );
}
