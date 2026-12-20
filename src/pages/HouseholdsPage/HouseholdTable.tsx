// HouseholdTable.tsx — 世帯一覧の PC 表示（テーブル）
import { MapPin, Tag, ChevronUp, ChevronDown } from 'lucide-react';
import {
  TYPE_LABELS,
  type SortKey,
  type HouseholdListViewProps,
} from './householdListShared';

// ── ソートアイコン ──────────────────────────────────────────────────────────
function SortIcon({ col, current }: { col: string; current: SortKey }) {
  if (current === `${col}_asc`) return <ChevronUp className="w-3 h-3 inline ml-0.5 text-blue-500" />;
  if (current === `${col}_desc`) return <ChevronDown className="w-3 h-3 inline ml-0.5 text-blue-500" />;
  return null;
}

interface HouseholdTableProps extends HouseholdListViewProps {
  sortKey: SortKey;
  onToggleSort: (col: 'name' | 'lastContact' | 'created') => void;
}

export function HouseholdTable({
  sortKey,
  onToggleSort,
  sorted,
  users,
  personCountByHousehold,
  contractCountByHousehold,
  canDeleteHousehold,
  showDelete,
  canEdit,
  canDeactivate,
  onOpen,
  onEdit,
  onDeactivate,
  onDelete,
}: HouseholdTableProps) {
  return (
        <div className="hidden md:block px-4 py-3">
          <table className="w-full bg-white rounded-xl border border-gray-200 text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th
                  className="text-left px-4 py-3 font-medium text-gray-600 cursor-pointer select-none whitespace-nowrap"
                  onClick={() => onToggleSort('name')}
                >
                  世帯名 <SortIcon col="name" current={sortKey} />
                </th>
                <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">区分</th>
                <th className="text-center px-3 py-3 font-medium text-gray-600 whitespace-nowrap">構成員</th>
                <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">エリア</th>
                <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">主担当</th>
                <th className="text-center px-3 py-3 font-medium text-gray-600 whitespace-nowrap">契約数</th>
                <th
                  className="text-left px-3 py-3 font-medium text-gray-600 cursor-pointer select-none whitespace-nowrap"
                  onClick={() => onToggleSort('lastContact')}
                >
                  最終接触 <SortIcon col="lastContact" current={sortKey} />
                </th>
                <th className="text-left px-3 py-3 font-medium text-gray-600 whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.map(customer => {
                const primaryUser = users.find(u => u.id === customer.primaryUserId);
                const personCount = personCountByHousehold.get(customer.id) ?? 0;
                const contractCount = contractCountByHousehold.get(customer.id) ?? 0;
                const canDel = canDeleteHousehold(customer.id);
                return (
                  <tr
                    key={customer.id}
                    className={`hover:bg-blue-50 transition-colors cursor-pointer ${customer.status === 'inactive' ? 'opacity-50' : ''}`}
                    onClick={() => onOpen(customer.id)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium text-gray-900">{customer.name}</span>
                        {customer.isFavorite && <span className="text-sm">⭐</span>}
                      </div>
                      {customer.tags.length > 0 && (
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {customer.tags.map(tag => (
                            <span key={tag} className="flex items-center gap-0.5 text-xs px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded-full">
                              <Tag className="w-2.5 h-2.5" />{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded-full">
                        {TYPE_LABELS[customer.type] ?? customer.type}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      {personCount > 0 ? (
                        <span className="text-xs px-2 py-1 bg-green-50 text-green-700 rounded-full">👪 {personCount}名</span>
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-sm text-gray-600 whitespace-nowrap">
                      {customer.area ? (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />{customer.area}
                        </span>
                      ) : <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-3 py-3 text-sm text-gray-700 whitespace-nowrap">
                      {primaryUser?.name ?? <span className="text-gray-400">未設定</span>}
                    </td>
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      {contractCount > 0 ? (
                        <span className="text-sm font-medium text-indigo-700">{contractCount}</span>
                      ) : <span className="text-gray-400 text-sm">0</span>}
                    </td>
                    <td className="px-3 py-3 text-sm text-gray-500 whitespace-nowrap">
                      {customer.lastContactDate ?? <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-3 py-3" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onOpen(customer.id)}
                          className="px-2.5 py-1 text-xs text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50"
                        >
                          詳細
                        </button>
                        {canEdit && customer.status === 'active' && (
                          <button
                            onClick={() => onEdit(customer.id)}
                            className="px-2 py-1 text-xs text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
                          >
                            編集
                          </button>
                        )}
                        {canDeactivate && customer.status === 'active' && (
                          <button
                            onClick={() => onDeactivate(customer.id)}
                            className="px-2 py-1 text-xs text-amber-600 border border-amber-200 rounded-lg hover:bg-amber-50"
                            aria-label={`${customer.name} を無効化`}
                          >
                            無効化
                          </button>
                        )}
                        {showDelete && (
                          <button
                            disabled={!canDel}
                            onClick={() => canDel && onDelete(customer.id)}
                            className={`px-2 py-1 text-xs border rounded-lg ${canDel ? 'text-red-600 border-red-200 hover:bg-red-50' : 'text-red-300 border-red-100 opacity-50 cursor-not-allowed'}`}
                            aria-label={`${customer.name} を削除`}
                            aria-disabled={!canDel}
                          >
                            削除
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
  );
}
