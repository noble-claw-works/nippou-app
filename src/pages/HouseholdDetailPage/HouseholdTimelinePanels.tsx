import type { ComponentProps } from "react";
import { HouseholdTimelineBody } from "./HouseholdTimelineBody";

type TimelineBodyProps = ComponentProps<typeof HouseholdTimelineBody>;

interface HouseholdTimelinePanelProps {
  historyEntries: TimelineBodyProps["historyEntries"];
  householdInteractions: NonNullable<TimelineBodyProps["interactions"]>;
  users: TimelineBodyProps["users"];
  onNavigate: TimelineBodyProps["onNavigate"];
  onAddInteraction: () => void;
}

/** モバイル: タイムライン (lg未満) */
export function HouseholdTimelineMobile({
  historyEntries,
  householdInteractions,
  users,
  onNavigate,
  onAddInteraction,
}: HouseholdTimelinePanelProps) {
  return (
          <section
            id="history-mobile"
            className="bg-white rounded-xl border border-gray-200 p-4 lg:hidden"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-gray-700">
                📅 対応履歴 (
                {historyEntries.length + householdInteractions.length}件)
              </h2>
              {historyEntries.length + householdInteractions.length > 0 && (
                <span className="text-xs text-gray-400">新しい順</span>
              )}
            </div>
            <button
              type="button"
              onClick={onAddInteraction}
              className="w-full mb-3 flex items-center justify-center gap-1.5 text-xs text-blue-600 border border-blue-300 border-dashed rounded-lg py-2 hover:bg-blue-50 transition-colors"
            >
              <span className="text-base leading-none">＋</span> 対応記録を追加
            </button>
            <HouseholdTimelineBody
              historyEntries={historyEntries}
              interactions={householdInteractions}
              users={users}
              onNavigate={onNavigate}
            />
          </section>
  );
}

/** 右カラム: タイムライン (lg以上) */
export function HouseholdTimelineAside({
  historyEntries,
  householdInteractions,
  users,
  onNavigate,
  onAddInteraction,
}: HouseholdTimelinePanelProps) {
  return (
      <aside
        id="history"
        className="hidden lg:flex lg:flex-col w-80 shrink-0 border-l border-gray-200 bg-white overflow-y-auto min-h-0"
      >
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-gray-700">
              📅 対応履歴 (
              {historyEntries.length + householdInteractions.length}件)
            </h2>
            {historyEntries.length + householdInteractions.length > 0 && (
              <span className="text-xs text-gray-400">新しい順</span>
            )}
          </div>
          <button
            type="button"
            onClick={onAddInteraction}
            className="w-full flex items-center justify-center gap-1.5 text-xs text-blue-600 border border-blue-300 border-dashed rounded-lg py-1.5 hover:bg-blue-50 transition-colors"
          >
            <span className="text-base leading-none">＋</span> 対応記録を追加
          </button>
        </div>
        <div className="flex-1 px-4 py-3">
          <HouseholdTimelineBody
            historyEntries={historyEntries}
            interactions={householdInteractions}
            users={users}
            onNavigate={onNavigate}
          />
        </div>
      </aside>
  );
}
