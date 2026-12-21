// HouseholdPickPane.tsx — 新規案件作成①ペイン: 世帯の検索・選択・新規登録＋世帯員（11/08 指示書 design.md §1.3）
// 選んでも画面は切り替わらず、右の②③が入力可になる。上段=世帯リスト、下段=選択中世帯の世帯員。

import { useEffect, useRef, useState } from "react";
import { useAppStore } from "../../store";
import { HouseholdRow } from "./HouseholdRow";
import { QuickHouseholdInlineForm } from "./QuickHouseholdInlineForm";
import { HouseholdMembersBlock } from "./HouseholdMembersBlock";

interface Props {
  selectedId: string;
  onSelect: (id: string) => void;
  /** インライン新規世帯フォームで登録した直後 */
  onCreated: (id: string) => void;
  /** 直前に新規登録した世帯 id（世帯員フォームの自動オープン用） */
  justCreatedId?: string | null;
  /** 「自分の担当のみ」チェックを出す（既定 true。false なら従来どおり全世帯） */
  mineFilter?: boolean;
}

export function HouseholdPickPane({
  selectedId,
  onSelect,
  onCreated,
  justCreatedId = null,
  mineFilter = true,
}: Props) {
  const { customers, persons, users, currentRole, currentUserId } = useAppStore();
  const [mineOnly, setMineOnly] = useState(true);
  const [search, setSearch] = useState("");
  const [showNew, setShowNew] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const q = search.trim();
  const active = customers.filter((c) => c.status === "active");
  // 検索中は担当に関係なく全世帯から探す
  const useMine = mineFilter && mineOnly && !q;
  const visible = active.filter(
    (c) => c.name.includes(q) && (!useMine || c.primaryUserId === currentUserId),
  );
  const userName = (id: string) => users.find((u) => u.id === id)?.name ?? "";
  const memberCount = (hid: string) =>
    persons.filter((p) => p.householdId === hid).length;
  const headNameOf = (hid: string) =>
    persons.find((p) => p.householdId === hid && p.relation === "head")?.name;

  // 選択中の行を見える位置へ（URL 初期選択・新規登録直後）
  useEffect(() => {
    if (!selectedId || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(
      `[data-household-id="${CSS.escape(selectedId)}"]`,
    );
    el?.scrollIntoView?.({ block: "nearest" });
  }, [selectedId]);

  const handleCreated = (id: string) => {
    setShowNew(false);
    setSearch("");
    onCreated(id);
  };

  return (
    <div className="flex flex-col lg:h-full min-h-0">
      <div
        data-testid="household-upper-block"
        className={`flex flex-col min-h-0 lg:flex-1 lg:basis-3/5 ${showNew ? "lg:overflow-y-auto" : ""}`}
      >
        <div className="flex gap-2 px-3 py-2 border-b border-gray-200 shrink-0">
          <input
            id="no-household"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="世帯名で検索"
            aria-label="世帯名で検索"
            className="flex-1 min-w-0 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
          {currentRole !== undefined && (
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="shrink-0 px-2 py-1 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              {showNew ? "閉じる" : "＋ 新規世帯"}
            </button>
          )}
        </div>

        {mineFilter && (
          <div className="px-3 py-1.5 border-b border-gray-100 shrink-0 text-xs text-gray-600">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                id="no-household-mine"
                type="checkbox"
                checked={mineOnly}
                onChange={(e) => setMineOnly(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 focus:ring-1 focus:ring-blue-400"
              />
              自分の担当のみ
            </label>
            {q && mineOnly && (
              <p data-testid="household-mine-note" className="mt-0.5 text-gray-500">
                検索中は全員の担当から探します
              </p>
            )}
          </div>
        )}

        {showNew && (
          <div data-testid="household-new-form" className="shrink-0">
            <QuickHouseholdInlineForm
              initialName={q}
              onCreated={handleCreated}
              onCancel={() => setShowNew(false)}
              onUseExisting={(id) => {
                setShowNew(false);
                setSearch("");
                onSelect(id);
              }}
            />
          </div>
        )}

        <div
          ref={listRef}
          className={`min-h-0 max-h-[40vh] lg:max-h-none ${showNew ? "lg:shrink-0 lg:overflow-visible" : "flex-1 overflow-y-auto"}`}
        >
          {visible.length === 0 ? (
            <p className="px-3 py-6 text-sm text-gray-400 text-center">
              {q
                ? "該当する世帯がありません。＋ 新規世帯 で登録できます"
                : useMine
                  ? "担当の世帯はありません。「自分の担当のみ」のチェックを外すと全世帯を表示します"
                  : "世帯が登録されていません"}
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {visible.map((h) => (
                <li key={h.id}>
                  <HouseholdRow
                    household={h}
                    memberCount={memberCount(h.id)}
                    ownerName={userName(h.primaryUserId)}
                    selected={h.id === selectedId}
                    onClick={() => {
                      setShowNew(false);
                      onSelect(h.id);
                    }}
                    headName={headNameOf(h.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {selectedId && (
        <div className="border-t border-gray-200 min-h-0 lg:basis-2/5 flex flex-col">
          <HouseholdMembersBlock
            key={selectedId}
            householdId={selectedId}
            autoOpenAdd={justCreatedId === selectedId}
          />
        </div>
      )}
    </div>
  );
}
