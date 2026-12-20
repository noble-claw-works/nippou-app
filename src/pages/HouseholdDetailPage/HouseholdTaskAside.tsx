import type { ComponentProps } from "react";
import { useNavigate } from "react-router-dom";
import type { Customer, Opportunity } from "../../types";
import { HouseholdTaskSection } from "./HouseholdTaskSection";

type TaskSectionProps = ComponentProps<typeof HouseholdTaskSection>;

interface HouseholdTaskAsideProps {
  customer: Customer;
  users: TaskSectionProps["users"];
  householdOpportunities: Opportunity[];
  onAddTask: TaskSectionProps["onAddTask"];
  onUpdateTask: TaskSectionProps["onUpdateTask"];
  onRemoveTask: TaskSectionProps["onRemoveTask"];
  onToggleDone: TaskSectionProps["onToggleDone"];
}

/** 中間カラム: タスク (lg以上) */
export function HouseholdTaskAside({
  customer,
  users,
  householdOpportunities,
  onAddTask,
  onUpdateTask,
  onRemoveTask,
  onToggleDone,
}: HouseholdTaskAsideProps) {
  const navigate = useNavigate();
  return (
      <aside className="hidden lg:flex lg:flex-col w-72 shrink-0 border-l border-gray-200 bg-white overflow-y-auto min-h-0">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-700">
            ☑️ タスク ({(customer.tasks ?? []).filter((t) => t.done).length}/{(customer.tasks ?? []).length})
          </h2>
        </div>
        <div className="flex-1 px-4 py-3">
          {/* ⑤ 世帯タスク＋商談タスクを同列に表示 */}
          <HouseholdTaskSection
            customer={customer}
            users={users}
            onAddTask={onAddTask}
            onUpdateTask={onUpdateTask}
            onRemoveTask={onRemoveTask}
            onToggleDone={onToggleDone}
          />
          {/* ⑤ 商談タスクセクション（商談があってタスクがある場合のみ表示） */}
          {householdOpportunities.some(
            (o) => (o.tasks ?? []).length > 0,
          ) && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="text-xs font-semibold text-gray-500 mb-2">
                📋 商談タスク
              </div>
              {householdOpportunities
                .filter((o) => (o.tasks ?? []).length > 0)
                .map((o) => (
                  <div key={o.id} className="mb-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/opportunities/${o.id}`)}
                      className="text-[11px] font-medium text-blue-500 hover:text-blue-700 mb-1 truncate w-full text-left cursor-pointer"
                    >
                      {o.title} →
                    </button>
                    {(o.tasks ?? []).map((t) => (
                      <div
                        key={t.id}
                        onClick={() => navigate(`/opportunities/${o.id}`)}
                        className="flex items-center gap-1.5 text-xs py-1 pl-2 border-l-2 border-gray-100 cursor-pointer hover:bg-gray-50 rounded-r"
                      >
                        <span
                          className={`flex-1 truncate ${
                            t.done
                              ? "line-through text-gray-300"
                              : "text-gray-700"
                          }`}
                        >
                          {t.title}
                        </span>
                        {t.dueDate && (
                          <span className="text-gray-400 whitespace-nowrap">
                            {t.dueDate}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
            </div>
          )}
        </div>
      </aside>
  );
}
