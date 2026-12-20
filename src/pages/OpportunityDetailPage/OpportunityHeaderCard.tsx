import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import type { Opportunity, Customer, User } from "../../types";
import { StageBadge } from "../../components/opportunity/StageBadge";
import { currentStage } from "../../utils/currentStage";
import { StageDatesPanel } from "../../components/opportunity/StageDatesPanel";
import { StageSelector } from "../../components/opportunity/StageSelector";
import {
  canQuickIssue,
  showQuickIssue as isQuickIssueStage,
  QUICK_ISSUE_NO_PRODUCT_HINT,
} from "./canQuickIssue";
import { isNextActionOverdue, OVERDUE_CLASS } from "../../utils/nextActionOverdue";

interface OpportunityHeaderCardProps {
  opp: Opportunity;
  household: Customer | undefined;
  owner: User | undefined;
  editingStage: boolean;
  onToggleEditingStage: () => void;
  onCloseStageSelector: () => void;
  onShowQuickIssue: () => void;
  onDelete: () => void;
}

export function OpportunityHeaderCard({
  opp,
  household,
  owner,
  editingStage,
  onToggleEditingStage,
  onCloseStageSelector,
  onShowQuickIssue,
  onDelete,
}: OpportunityHeaderCardProps) {
  return (
      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{opp.title}</h1>
            <div className="mt-1 flex items-center gap-2 flex-wrap text-sm text-gray-500">
              <Link
                to={`/households/${opp.householdId}`}
                className="text-blue-600 hover:underline font-medium"
                onClick={(e) => e.stopPropagation()}
              >
                {household?.name ?? '（世帯情報なし）'}
              </Link>
              <span>・</span>
              <span>担当: {owner?.name ?? opp.ownerId}</span>
              {opp.totalMonthlyPremium && (
                <>
                  <span>・</span>
                  <span className="font-medium text-gray-700">
                    ¥{opp.totalMonthlyPremium.toLocaleString()}/月
                  </span>
                </>
              )}
            </div>
          </div>
          <button
            onClick={onDelete}
            className="p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-4 flex items-center gap-3 flex-wrap">
          <StageBadge stage={currentStage(opp)} size="lg" />
          <button
            onClick={onToggleEditingStage}
            className="text-sm text-blue-600 hover:underline"
          >
            {editingStage ? "キャンセル" : "ステージを変更"}
          </button>
          {isQuickIssueStage(opp) && (
            <span className="flex items-center gap-2">
              <button
                onClick={onShowQuickIssue}
                disabled={!canQuickIssue(opp)}
                title={
                  canQuickIssue(opp) ? undefined : QUICK_ISSUE_NO_PRODUCT_HINT
                }
                className="flex items-center gap-1 px-3 py-1.5 text-xs bg-green-600 text-white rounded-lg cursor-pointer hover:bg-green-700 disabled:bg-gray-300 disabled:text-gray-600 disabled:cursor-not-allowed"
              >
                🎉 契約発行（受注）
              </button>
              {!canQuickIssue(opp) && (
                <span className="text-xs text-gray-600">
                  {QUICK_ISSUE_NO_PRODUCT_HINT}
                </span>
              )}
            </span>
          )}
          {opp.nextAction && (
            <span
              className={`text-sm ${isNextActionOverdue(opp.nextActionDate) ? OVERDUE_CLASS : "text-gray-500"}`}
              data-overdue={
                isNextActionOverdue(opp.nextActionDate) || undefined
              }
            >
              次: {opp.nextAction}
              {opp.nextActionDate && ` (${opp.nextActionDate})`}
            </span>
          )}
        </div>
        <StageDatesPanel opp={opp} />
        {editingStage && (
          <div className="mt-3">
            <StageSelector
              opportunity={opp}
              onClose={onCloseStageSelector}
            />
          </div>
        )}
      </div>
  );
}
