// MemberDetailPage.tsx — 社員詳細（User）3列レイアウト
// 左: 基本情報 / 中: 担当タスク横断 / 右: 活動履歴

import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye } from "lucide-react";
import { useAppStore } from "../store";
import { ROLE_LABELS } from "../utils";
import { getManagersOf } from "../utils/orgChart";
import {
  STATUS_LABEL,
  buildActivities,
  buildAssignedTasks,
  formatDate,
} from "./MemberDetailPage/memberData";
import {
  MemberTaskCardMobile,
  MemberTaskAside,
} from "./MemberDetailPage/MemberTaskPanels";
import {
  MemberActivityCardMobile,
  MemberActivityAside,
} from "./MemberDetailPage/MemberActivityPanels";

// ─── MemberDetailPage ────────────────────────────────────────────────────────

export function MemberDetailPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();

  const {
    users,
    teams,
    customers,
    opportunities,
    renewalCases,
    customerInteractions,
    reports,
  } = useAppStore();

  const user = users.find((u) => u.id === userId);

  // ─── ユーザーが存在しない場合 ────────────────────────────────────────────

  if (!user) {
    return (
      <div className="px-4 py-8 text-center text-gray-500">
        <p className="text-2xl mb-2">🔍</p>
        <p className="text-sm">社員が見つかりません</p>
        <button
          onClick={() => navigate(-1)}
          className="mt-4 flex items-center gap-1.5 text-sm text-blue-600 hover:underline mx-auto"
        >
          <ArrowLeft className="w-4 h-4" /> 戻る
        </button>
      </div>
    );
  }

  // ─── 所属チーム ──────────────────────────────────────────────────────────

  const userTeams = teams.filter((t) => user.teamIds.includes(t.id));

  // ─── 上長 ────────────────────────────────────────────────────────────────

  const managers = getManagersOf(user.id, users, teams);

  // ─── 担当タスク横断集計 / 活動履歴統合 ────────────────────────────────
  const assignedTasks = buildAssignedTasks(
    user.id,
    customers,
    opportunities,
    renewalCases,
  );
  const activities = buildActivities(
    user.id,
    renewalCases,
    customerInteractions,
    reports,
  );

  // ─── ステータス表示 ──────────────────────────────────────────────────────

  const statusInfo = STATUS_LABEL[user.status] ?? {
    label: user.status,
    color: "bg-gray-100 text-gray-600",
  };

  // ─── 役職 ────────────────────────────────────────────────────────────────

  const roleLabel = ROLE_LABELS[user.role] ?? user.role;

  // ─── レンダリング ─────────────────────────────────────────────────────────

  const doneTasks = assignedTasks.filter((t) => t.done);
  const pendingTasks = assignedTasks.filter((t) => !t.done);

  return (
    <div className="flex h-full min-h-0">
      {/* ─── 左カラム: 基本情報 ─── */}
      <div className="flex-1 min-w-0 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-4">
          {/* 戻るボタン */}
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-4 h-4" /> 戻る
          </button>

          {/* ヘッダーカード */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
            <div className="flex items-center gap-4">
              {/* アバター */}
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-xl font-bold text-blue-700 flex-shrink-0">
                {user.avatarInitials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl font-bold text-gray-900">{user.name}</h1>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusInfo.color}`}
                  >
                    {statusInfo.label}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-0.5">{user.email}</p>
              </div>
            </div>
          </div>

          {/* 基本情報セクション */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">基本情報</h2>
            <dl className="grid grid-cols-1 gap-y-3 text-sm">
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-gray-400">ロール</dt>
                <dd className="text-gray-800 font-medium">{roleLabel}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-gray-400">メール</dt>
                <dd className="text-gray-800">{user.email}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-gray-400">所属チーム</dt>
                <dd className="text-gray-800">
                  {userTeams.length > 0
                    ? userTeams.map((t) => t.name).join("、")
                    : <span className="text-gray-400">未所属</span>}
                </dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-gray-400">上長</dt>
                <dd className="text-gray-800">
                  {managers.length > 0
                    ? managers.map((m) => m.name).join("、")
                    : <span className="text-gray-400">上長未設定</span>}
                </dd>
              </div>
              {user.lastLogin && (
                <div className="flex gap-3">
                  <dt className="w-24 shrink-0 text-gray-400">最終ログイン</dt>
                  <dd className="text-gray-800">{formatDate(user.lastLogin)}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* チーム詳細セクション */}
          {userTeams.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">所属チーム詳細</h2>
              <div className="space-y-3">
                {userTeams.map((team) => {
                  const teamManagers = team.managerIds
                    .map((mid) => users.find((u) => u.id === mid))
                    .filter(Boolean);
                  return (
                    <div key={team.id} className="border border-gray-100 rounded-lg p-3">
                      <div className="font-medium text-gray-800 text-sm">{team.name}</div>
                      {team.description && (
                        <p className="text-xs text-gray-500 mt-0.5">{team.description}</p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">
                        チームマネージャー:{" "}
                        {teamManagers.length > 0
                          ? teamManagers.map((m) => m!.name).join("、")
                          : "未設定"}
                      </p>
                      <p className="text-xs text-gray-400">
                        メンバー数: {team.memberIds.length}名
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* モバイル: タスク (lg未満) */}
          <div className="lg:hidden">
            <MemberTaskCardMobile
              assignedTasks={assignedTasks}
              pendingTasks={pendingTasks}
            />
          </div>

          {/* モバイル: 活動履歴 (lg未満) */}
          <div className="lg:hidden">
            <MemberActivityCardMobile activities={activities} />
          </div>
        </div>
      </div>

      {/* ─── 中間カラム: 担当タスク (lg以上) ─── */}
      <MemberTaskAside
        assignedTasks={assignedTasks}
        pendingTasks={pendingTasks}
        doneTasks={doneTasks}
      />

      {/* ─── 右カラム: 活動履歴 (lg以上) ─── */}
      <MemberActivityAside activities={activities} />
    </div>
  );
}

// Eye アイコンは導線用の参照として再エクスポート (使わなければ削除可)
export { Eye };
