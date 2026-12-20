// HouseholdListFull.tsx — 世帯タブ本格一覧（工程F改修・#305）
// PC: テーブル表示 / スマホ: カード表示
// 400行以内

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus } from 'lucide-react';
import { useAppStore } from '../../store';
import { canDeleteCustomer } from '../../utils/customerAttachment';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { HouseholdForm } from '../../components/household/HouseholdForm';
import { createHouseholdWithHead } from '../../utils/createHouseholdWithHead';
import type { CustomerType } from '../../types';
import type { SortKey } from './householdListShared';
import { HouseholdTable } from './HouseholdTable';
import { HouseholdCards } from './HouseholdCards';

// ── メイン ──────────────────────────────────────────────────────────────────
export function HouseholdListFull() {
  const navigate = useNavigate();
  const {
    customers,
    persons,
    users,
    reports,
    opportunities,
    addCustomer,
    addPerson,
    updateCustomer,
    deactivateCustomer,
    deleteCustomer,
    currentRole,
    addToast,
  } = useAppStore();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('name_asc');
  const [showNew, setShowNew] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deactivateId, setDeactivateId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const attachmentState = { reports };

  // 構成員数
  const personCountByHousehold = (() => {
    const map = new Map<string, number>();
    for (const p of persons) {
      map.set(p.householdId, (map.get(p.householdId) ?? 0) + 1);
    }
    return map;
  })();

  // 契約数 (proposalProducts 合計)
  const contractCountByHousehold = (() => {
    const map = new Map<string, number>();
    for (const opp of opportunities) {
      const cnt = opp.proposalProducts?.length ?? 0;
      map.set(opp.householdId, (map.get(opp.householdId) ?? 0) + cnt);
    }
    return map;
  })();

  const filtered = customers.filter(c => {
    if (query && !c.name.toLowerCase().includes(query.toLowerCase()) && !c.area.toLowerCase().includes(query.toLowerCase())) return false;
    if (typeFilter && c.type !== typeFilter) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sortKey) {
      case 'name_asc': return a.name.localeCompare(b.name, 'ja');
      case 'name_desc': return b.name.localeCompare(a.name, 'ja');
      case 'lastContact_desc': {
        const av = a.lastContactDate ?? '';
        const bv = b.lastContactDate ?? '';
        return av === bv ? a.name.localeCompare(b.name, 'ja') : bv.localeCompare(av);
      }
      case 'created_desc': return (b.id ?? '').localeCompare(a.id ?? '');
      default: return 0;
    }
  });

  const toggleSort = (col: 'name' | 'lastContact' | 'created') => {
    const asc = `${col}_asc` as SortKey;
    const desc = `${col}_desc` as SortKey;
    setSortKey(s => (s === asc ? desc : asc));
  };

  const editingCustomer = editId ? customers.find(c => c.id === editId) : null;
  const canAdd = currentRole !== undefined;
  const canEdit = currentRole !== undefined;
  const canDeactivate = currentRole !== undefined;

  const listViewProps = {
    sorted,
    users,
    personCountByHousehold,
    contractCountByHousehold,
    canDeleteHousehold: (customerId: string) =>
      canDeleteCustomer(attachmentState, customerId, currentRole),
    showDelete: currentRole !== undefined,
    canEdit,
    canDeactivate,
    onOpen: (customerId: string) => navigate(`/households/${customerId}`),
    onEdit: (customerId: string) => setEditId(customerId),
    onDeactivate: (customerId: string) => setDeactivateId(customerId),
    onDelete: (customerId: string) => setDeleteId(customerId),
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-gray-50">
      {/* ── ヘッダーバー ── */}
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200 shrink-0">
        <h1 className="text-base font-semibold text-gray-800">👥 世帯一覧</h1>
        {canAdd && (
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" /> 世帯を追加
          </button>
        )}
      </div>

      {/* ── フィルタバー ── */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 bg-white border-b border-gray-100 shrink-0">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="世帯名・エリアで検索"
            className="w-full pl-8 pr-3 border border-gray-200 rounded-lg py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
        </div>
        <select
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value)}
          className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none"
        >
          <option value="">すべての区分</option>
          <option value="individual">個人</option>
          <option value="corporate">法人</option>
          <option value="prospect">見込み</option>
        </select>
        <select
          value={sortKey}
          onChange={e => setSortKey(e.target.value as SortKey)}
          aria-label="ソート順"
          className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none"
        >
          <option value="name_asc">氏名順↑</option>
          <option value="name_desc">氏名順↓</option>
          <option value="lastContact_desc">最終接触↓</option>
          <option value="created_desc">登録順↓</option>
        </select>
        <span className="text-sm text-gray-500">
          {sorted.length}件{(query || typeFilter) ? `（全${customers.length}件中）` : ''}
        </span>
        {(query || typeFilter) && (
          <button
            onClick={() => { setQuery(''); setTypeFilter(''); }}
            className="text-sm text-blue-500 hover:underline"
          >
            クリア
          </button>
        )}
      </div>

      {/* ── コンテンツ ── */}
      <div className="flex-1 overflow-y-auto">
        {sorted.length === 0 ? (
          <div className="py-16">
            <EmptyState
              icon="👥"
              title="世帯が見つかりません"
              action={canAdd ? { label: '+ 世帯を追加', onClick: () => setShowNew(true) } : undefined}
            />
          </div>
        ) : (
          <>
            <HouseholdTable
              {...listViewProps}
              sortKey={sortKey}
              onToggleSort={toggleSort}
            />

            {/* ── スマホ: カード ── */}
            <HouseholdCards {...listViewProps} />
          </>
        )}
      </div>

      {/* ── 世帯追加モーダル ── */}
      <Modal open={showNew} onClose={() => setShowNew(false)} title="新しい世帯を追加" size="md">
        <HouseholdForm
          onSave={(data, headName) => {
            // W6b 裁定④: 世帯主（法人は代表者）を世帯員1人目として同時に作る（QuickHouseholdModal と共通ヘルパー）
            const id = createHouseholdWithHead(
              { addCustomer, addPerson, updateCustomer },
              {
                name: data.name ?? '',
                headName,
                type: (data.type ?? 'individual') as CustomerType,
                primaryUserId: data.primaryUserId ?? '',
                area: data.area ?? '',
                tags: data.tags ?? [],
                memo: data.memo ?? '',
                familyMemo: data.familyMemo ?? '',
              },
            );
            setShowNew(false);
            if (!id) {
              addToast({ type: 'error', message: '世帯の登録に失敗しました' });
              return;
            }
            addToast({ type: 'success', message: '世帯を追加しました' });
          }}
          onCancel={() => setShowNew(false)}
          onOpenExisting={id => {
            setShowNew(false);
            navigate(`/households/${id}`);
          }}
        />
      </Modal>

      {/* ── 世帯編集モーダル ── */}
      {editingCustomer && (
        <Modal open={!!editId} onClose={() => setEditId(null)} title="世帯を編集" size="md">
          <HouseholdForm
            initial={editingCustomer}
            onSave={data => {
              updateCustomer(editingCustomer.id, data);
              setEditId(null);
              addToast({ type: 'success', message: '変更を保存しました' });
            }}
            onCancel={() => setEditId(null)}
          />
        </Modal>
      )}

      {/* ── 無効化確認 ── */}
      <ConfirmDialog
        open={!!deactivateId}
        onClose={() => setDeactivateId(null)}
        onConfirm={() => {
          deactivateCustomer(deactivateId!);
          addToast({ type: 'info', message: '世帯を無効化しました' });
          setDeactivateId(null);
        }}
        title="世帯を無効化しますか？"
        message={<p>「{customers.find(c => c.id === deactivateId)?.name}」を無効化します。</p>}
        confirmLabel="無効化する"
      />

      {/* ── 削除確認 ── */}
      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId && !canDeleteCustomer(attachmentState, deleteId, currentRole)) {
            addToast({ type: 'error', message: '付帯情報あり世帯は admin/executive のみ削除可能です' });
            setDeleteId(null);
            return;
          }
          deleteCustomer(deleteId!);
          addToast({ type: 'success', message: '世帯を削除しました' });
          setDeleteId(null);
        }}
        title="世帯を完全に削除しますか？"
        message={
          <div className="space-y-2">
            <p>「{customers.find(c => c.id === deleteId)?.name}」を削除します。</p>
            <p className="text-sm text-red-600">❌ この操作は取り消しできません。</p>
          </div>
        }
        confirmLabel="削除する"
      />
    </div>
  );
}
