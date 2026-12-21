import type { ComponentProps } from "react";
import type { Opportunity, User, Task } from "../../types";
import { TasksTab } from "./TasksTab";
import { visibleOpportunityTasks } from "../../utils/oppTaskGroups";

interface OpportunityTasksHandlers {
  opp: Opportunity;
  users: User[];
  opportunityId: string;
  onToggleTask: (opportunityId: string, taskId: string, done: boolean) => void;
  onAddTask: (
    opportunityId: string,
    task: Omit<Task, "id" | "createdAt" | "updatedAt">,
  ) => void;
  onUpdateTask: (
    opportunityId: string,
    taskId: string,
    patch: Parameters<ComponentProps<typeof TasksTab>["onUpdate"]>[1],
  ) => void;
  onRemoveTask: (opportunityId: string, taskId: string) => void;
}

function OpportunityTasksList({
  opp,
  users,
  opportunityId: id,
  onToggleTask,
  onAddTask,
  onUpdateTask,
  onRemoveTask,
}: OpportunityTasksHandlers) {
  return (
    <TasksTab
      opp={opp}
      users={users}
      onToggle={(taskId, done) => onToggleTask(id, taskId, done)}
      onAdd={(task) =>
        onAddTask(id, task as Omit<Task, "id" | "createdAt" | "updatedAt">)
      }
      onUpdate={(taskId, patch) => onUpdateTask(id, taskId, patch)}
      onRemove={(taskId) => onRemoveTask(id, taskId)}
    />
  );
}

/** モバイル: タスク (lg未満) */
export function OpportunityTasksMobile(props: OpportunityTasksHandlers) {
  return (
    <div className="mt-4 lg:hidden">
      <OpportunityTasksList {...props} />
    </div>
  );
}

/** 中央カラム: タスク (lg以上) */
export function OpportunityTasksAside(props: OpportunityTasksHandlers) {
  const oppTasks = visibleOpportunityTasks(props.opp);
  const doneTaskCount = oppTasks.filter((t) => t.done).length;
  return (
      <aside className="hidden lg:flex lg:flex-col w-72 shrink-0 border-l border-gray-200 bg-white overflow-y-auto min-h-0">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-700">
            ☑️ タスク ({doneTaskCount}/{oppTasks.length})
          </h2>
        </div>
        <div className="flex-1 px-4 py-3">
          <OpportunityTasksList {...props} />
        </div>
      </aside>
  );
}
