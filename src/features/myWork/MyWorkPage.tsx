// =====================================================
// MyWorkPage — 「マイワーク」タブ（提案用ダミー）。担当者本人の予定・タスク・案件・商品をひと目で
//  対象者: ?user= があればそのユーザー（権限範囲内）、無ければヘッダーで選択中のユーザー
// =====================================================
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useAppStore } from "../../store";
import { PersonSelector } from "../../components/sales/PersonSelector";
import { buildMyWorkAppointments } from "../../data/seed/my-work-appointments";
import { localDateStr } from "../../utils/localDate";
import { getScopeUsers } from "../../utils/salesMetrics";
import { addDaysStr } from "../../utils/myWorkDates";
import { buildMyWork, type MyTaskRow } from "./model";
import { SummaryBand } from "./SummaryBand";
import { ScheduleBlock } from "./ScheduleBlock";
import { TaskBlock } from "./TaskBlock";
import { StalledBlock } from "./StalledBlock";
import { NearContractBlock } from "./NearContractBlock";
import { MonthBlock } from "./MonthBlock";

function nowHHmm(): string {
  const n = new Date();
  return `${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
}

export function MyWorkPage() {
  const { currentRole, currentUserId, users, teams, opportunities, customers, policies, getTarget, toggleOppTaskDone } =
    useAppStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = localDateStr();

  const scopeUsers = useMemo(
    () => getScopeUsers(currentRole, currentUserId, users, teams),
    [currentRole, currentUserId, users, teams],
  );
  const wanted = searchParams.get("user") ?? currentUserId;
  const userId = scopeUsers.some((u) => u.id === wanted) ? wanted : currentUserId;
  const user = users.find((u) => u.id === userId);

  const appointments = useMemo(() => buildMyWorkAppointments(today), [today]);
  const householdNames = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c.name])),
    [customers],
  );
  const model = useMemo(
    () => buildMyWork({ userId, today, now: nowHHmm(), opportunities, appointments, householdNames }),
    [userId, today, opportunities, appointments, householdNames],
  );

  const onDone = (r: MyTaskRow) => toggleOppTaskDone(r.oppId, r.taskId, true, today);
  const setUser = (id: string) =>
    setSearchParams((p) => {
      const n = new URLSearchParams(p);
      n.set("user", id);
      return n;
    });
  const period = today.slice(0, 7);

  return (
    <div data-testid="my-work-page" className="min-w-0 space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-bold text-gray-800">
          🗂 マイワーク
          <span className="ml-2 rounded-full bg-blue-50 px-2.5 py-0.5 text-sm font-semibold text-blue-700">
            {user?.name ?? ""}さん
          </span>
        </h1>
        {scopeUsers.length > 1 && <PersonSelector users={scopeUsers} selectedUserId={userId} onChange={setUser} />}
      </div>
      <p className="text-xs text-gray-500">担当案件・タスク・アポイントをまとめて確認し、日々の業務を滞りなく進めるためのページです（提案・ダミーデータ含む）。</p>
      <SummaryBand summary={model.summary} />
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <ScheduleBlock
            today={model.schedule.today}
            tomorrow={model.schedule.tomorrow}
            todayStr={today}
            tomorrowStr={addDaysStr(today, 1)}
          />
          <StalledBlock rows={model.stalled} />
          <NearContractBlock rows={model.nearContract} />
        </div>
        <div className="min-w-0 space-y-4">
          <TaskBlock tasks={model.tasks} onDone={onDone} />
          <MonthBlock policies={policies} userId={userId} period={period} target={getTarget("individual", userId, "monthly", period)} />
        </div>
      </div>
    </div>
  );
}
