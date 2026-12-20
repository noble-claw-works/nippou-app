import { formatDate, type ActivityEntry } from "./memberData";

interface MemberActivityPanelProps {
  activities: ActivityEntry[];
}

/** モバイル: 活動履歴 (lg未満) */
export function MemberActivityCardMobile({ activities }: MemberActivityPanelProps) {
  return (
          <div className="lg:hidden">
            <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-gray-700">
                  📅 活動履歴 ({activities.length}件)
                </h2>
                {activities.length > 0 && (
                  <span className="text-xs text-gray-400">新しい順</span>
                )}
              </div>
              {activities.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">活動履歴なし</p>
              ) : (
                <div className="space-y-2">
                  {activities.map((a) => (
                    <div key={a.id} className="text-xs border-l-2 border-gray-200 pl-3 py-1">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className={`px-1.5 rounded-full text-[10px] ${a.color}`}>
                          {a.label}
                        </span>
                        <span className="text-gray-400">{formatDate(a.at)}</span>
                      </div>
                      <p className="text-gray-700 line-clamp-2">{a.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
  );
}

/** 右カラム: 活動履歴 (lg以上) */
export function MemberActivityAside({ activities }: MemberActivityPanelProps) {
  return (
      <aside className="hidden lg:flex lg:flex-col w-80 shrink-0 border-l border-gray-200 bg-white overflow-y-auto min-h-0">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-700">
              📅 活動履歴 ({activities.length}件)
            </h2>
            {activities.length > 0 && (
              <span className="text-xs text-gray-400">新しい順</span>
            )}
          </div>
        </div>
        <div className="flex-1 px-4 py-3">
          {activities.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-8">活動履歴なし</p>
          ) : (
            <div className="space-y-2">
              {activities.map((a) => (
                <div key={a.id} className="text-xs border-l-2 border-gray-200 pl-3 py-1.5">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className={`px-1.5 rounded-full text-[10px] font-medium ${a.color}`}>
                      {a.label}
                    </span>
                    <span className="text-gray-400">{formatDate(a.at)}</span>
                  </div>
                  <p className="text-gray-700 line-clamp-3">{a.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
  );
}
