import type { EnrichedTask } from "./memberData";

interface MemberTaskPanelProps {
  pendingTasks: EnrichedTask[];
  doneTasks: EnrichedTask[];
  assignedTasks: EnrichedTask[];
}

/** モバイル: タスク (lg未満) */
export function MemberTaskCardMobile({
  assignedTasks,
  pendingTasks,
}: Pick<MemberTaskPanelProps, "assignedTasks" | "pendingTasks">) {
  return (
          <div className="lg:hidden">
            <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">
                ☑️ 担当タスク ({pendingTasks.length}/{assignedTasks.length})
              </h2>
              {assignedTasks.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">担当タスクなし</p>
              ) : (
                <div className="space-y-2">
                  {assignedTasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-start gap-2 text-xs py-1.5 border-b border-gray-50 last:border-0"
                    >
                      <span
                        className={`mt-0.5 w-3.5 h-3.5 flex-shrink-0 rounded-sm border flex items-center justify-center ${
                          t.done
                            ? "border-green-400 bg-green-50 text-green-500"
                            : "border-gray-300"
                        }`}
                      >
                        {t.done && "✓"}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span
                          className={`block truncate ${
                            t.done ? "line-through text-gray-300" : "text-gray-700"
                          }`}
                        >
                          {t.title}
                        </span>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className={`px-1.5 py-0 rounded-full text-[10px] ${t.originColor}`}>
                            {t.originLabel}
                          </span>
                          {t.dueDate && (
                            <span className="text-gray-400">{t.dueDate}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
  );
}

/** 中間カラム: 担当タスク (lg以上) */
export function MemberTaskAside({
  assignedTasks,
  pendingTasks,
  doneTasks,
}: MemberTaskPanelProps) {
  return (
      <aside className="hidden lg:flex lg:flex-col w-72 shrink-0 border-l border-gray-200 bg-white overflow-y-auto min-h-0">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-700">
            ☑️ 担当タスク ({pendingTasks.length}/{assignedTasks.length})
          </h2>
        </div>
        <div className="flex-1 px-4 py-3">
          {assignedTasks.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-8">担当タスクなし</p>
          ) : (
            <div className="space-y-1.5">
              {/* 未完了タスク */}
              {pendingTasks.length > 0 && (
                <div>
                  {pendingTasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-start gap-2 text-xs py-2 border-b border-gray-50 last:border-0"
                    >
                      <span className="mt-0.5 w-3.5 h-3.5 flex-shrink-0 rounded-sm border border-gray-300" />
                      <div className="flex-1 min-w-0">
                        <span className="block truncate text-gray-700">{t.title}</span>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className={`px-1.5 rounded-full text-[10px] ${t.originColor}`}>
                            {t.originLabel}
                          </span>
                          {t.dueDate && (
                            <span className="text-gray-400">{t.dueDate}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {/* 完了タスク */}
              {doneTasks.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="text-[10px] font-medium text-gray-400 mb-1.5">完了済み</div>
                  {doneTasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-start gap-2 text-xs py-2 border-b border-gray-50 last:border-0"
                    >
                      <span className="mt-0.5 w-3.5 h-3.5 flex-shrink-0 rounded-sm border border-green-400 bg-green-50 text-green-500 flex items-center justify-center text-[10px]">
                        ✓
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="block truncate line-through text-gray-300">
                          {t.title}
                        </span>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className={`px-1.5 rounded-full text-[10px] ${t.originColor}`}>
                            {t.originLabel}
                          </span>
                          {t.dueDate && (
                            <span className="text-gray-400">{t.dueDate}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
  );
}
