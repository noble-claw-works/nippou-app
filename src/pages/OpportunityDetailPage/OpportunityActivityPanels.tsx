import { Link } from "react-router-dom";
import { PencilLine } from "lucide-react";
import type { ComponentProps } from "react";
import { ActivityTimeline } from "./ActivityTimeline";

interface OpportunityActivityPanelProps {
  opportunityId: string;
  blocks: ComponentProps<typeof ActivityTimeline>["blocks"];
  openRecord: (reportId: string) => void;
}

/** モバイル: 活動履歴 (lg未満)。W6: 記録ボタンを出すため 0 件でも表示 */
export function OpportunityActivityMobile({
  opportunityId,
  blocks: relatedBlocks,
  openRecord,
}: OpportunityActivityPanelProps) {
  return (
          <div className="bg-white rounded-xl border border-gray-200 p-4 mt-4 lg:hidden">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-700">
                📅 活動履歴 ({relatedBlocks.length}件)
              </h2>
              <Link
                to={`/opportunities/${opportunityId}/report`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  openRecord("new");
                }}
                data-record-activity-trigger
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-700"
                data-testid="record-activity-button-mobile"
              >
                <PencilLine className="h-4 w-4" aria-hidden="true" />
                活動を記録
              </Link>
            </div>
            <ActivityTimeline blocks={relatedBlocks} opportunityId={opportunityId} onEditReport={openRecord} mobile />
          </div>
  );
}

/** 右カラム: 活動履歴 (lg以上) */
export function OpportunityActivityAside({
  opportunityId,
  blocks: relatedBlocks,
  openRecord,
}: OpportunityActivityPanelProps) {
  return (
      <aside className="hidden lg:flex lg:flex-col w-80 shrink-0 border-l border-gray-200 bg-white overflow-y-auto min-h-0">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">
            📅 活動履歴 ({relatedBlocks.length}件)
            {relatedBlocks.length > 0 && (
              <span className="ml-1 text-xs font-normal text-gray-400">新しい順</span>
            )}
          </h2>
          <Link
            to={`/opportunities/${opportunityId}/report`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              openRecord("new");
            }}
            data-record-activity-trigger
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-700"
            data-testid="record-activity-button"
          >
            <PencilLine className="h-4 w-4" aria-hidden="true" />
            活動を記録
          </Link>
        </div>
        <div className="flex-1 px-4 py-3">
          <ActivityTimeline blocks={relatedBlocks} opportunityId={opportunityId} onEditReport={openRecord} />
        </div>
      </aside>
  );
}
