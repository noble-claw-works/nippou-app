// 活動履歴タイムライン（右サイドバー + モバイル縦積み共用）
import { Link } from "react-router-dom";
import type { BlockType } from "../../types";
import { formatActivityWhen } from "../../utils/opportunityActivities";

interface ActivityBlock {
  id: string;
  type: BlockType;
  startTime: string;
  endTime: string;
  /** 日報の日付（商談日・報告日・到達日） */
  date?: string;
  /** 時刻未入力（日付のみ表示） */
  timeUnspecified?: boolean;
  title?: string;
  memo?: string;
  result?: string;
  /** W6: 商談活動報告由来なら報告 id（行から開いて直せる） */
  sourceReportId?: string;
}

interface ActivityTimelineProps {
  blocks: ActivityBlock[];
  mobile?: boolean;
  /** W8: 指定時、「開いて直す」はページ遷移せずこの関数（モーダルを開く）を呼ぶ。href は新タブ/直リンク用に残す */
  onEditReport?: (reportId: string) => void;
  /** 指定時、活動報告由来の行に「開いて直す」リンクを出す */
  opportunityId?: string;
}

export function ActivityTimeline({
  blocks,
  mobile,
  onEditReport,
  opportunityId,
}: ActivityTimelineProps) {
  if (blocks.length === 0) {
    return (
      <p className="text-sm text-gray-400 py-6 text-center">
        活動履歴がありません
      </p>
    );
  }

  return (
    <div className={`relative pl-6 ${mobile ? "" : ""}`}>
      <div
        className="absolute left-2 top-2 bottom-2 w-px bg-gradient-to-b from-blue-200 via-blue-100 to-transparent"
        aria-hidden="true"
      />
      <ul className="space-y-3">
        {blocks.map((block) => (
          <li key={block.id} className="relative">
            <span
              className="absolute -left-[18px] top-3 w-3 h-3 rounded-full bg-white border-2 border-blue-400 shadow-sm"
              aria-hidden="true"
            />
            <div className="border border-gray-200 border-l-4 border-l-blue-400 rounded-lg p-3 bg-blue-50/20">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-semibold text-gray-900 tabular-nums">
                  {formatActivityWhen({ ...block, date: block.date ?? "" })}
                </span>
                {opportunityId && block.sourceReportId && (
                  <Link
                    to={`/opportunities/${opportunityId}/reports/${block.sourceReportId}`}
                    className="ml-auto inline-flex min-h-[32px] items-center rounded px-2 text-xs text-blue-600 hover:bg-blue-50 hover:underline"
                    aria-label={`${formatActivityWhen({ ...block, date: block.date ?? "" })} の活動を開いて直す`}
                    data-testid="activity-edit-link"
                    onClick={(e) => {
                      if (!onEditReport || !block.sourceReportId) return;
                      // 修飾キー付き（新規タブ等）は通常のリンクとして動かす
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                      e.preventDefault();
                      onEditReport(block.sourceReportId);
                    }}
                  >
                    開いて直す
                  </Link>
                )}
              </div>
              {block.title && (
                <p className="text-sm font-medium text-gray-900 mb-1">
                  {block.title}
                </p>
              )}
              {block.memo && (
                <p className="text-sm text-gray-600 whitespace-pre-wrap break-words leading-relaxed">
                  {block.memo}
                </p>
              )}
              {block.result && (
                <div className="mt-2 text-xs bg-white rounded px-2 py-1 border border-gray-100">
                  <span className="text-gray-500">結果: </span>
                  <span className="text-gray-800">{block.result}</span>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
