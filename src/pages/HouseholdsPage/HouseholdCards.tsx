// HouseholdCards.tsx — 世帯一覧のスマホ表示（カード）
import { MapPin, Tag } from 'lucide-react';
import { TYPE_LABELS, type HouseholdListViewProps } from './householdListShared';

export function HouseholdCards({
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
}: HouseholdListViewProps) {
  return (
        <div className="md:hidden px-3 py-3 space-y-3">
          {sorted.map(customer => {
            const primaryUser = users.find(u => u.id === customer.primaryUserId);
            const personCount = personCountByHousehold.get(customer.id) ?? 0;
            const contractCount = contractCountByHousehold.get(customer.id) ?? 0;
            const canDel = canDeleteHousehold(customer.id);
            return (
              <div
                key={customer.id}
                className={`bg-white rounded-xl border border-gray-200 p-4 shadow-sm ${customer.status === 'inactive' ? 'opacity-50' : ''}`}
                onClick={() => onOpen(customer.id)}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-gray-900 text-base">{customer.name}</span>
                      {customer.isFavorite && <span>⭐</span>}
                      <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                        {TYPE_LABELS[customer.type] ?? customer.type}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-500">
                      {personCount > 0 && <span className="text-green-700">👪 {personCount}名</span>}
                      {customer.area && (
                        <span className="flex items-center gap-0.5">
                          <MapPin className="w-3 h-3" />{customer.area}
                        </span>
                      )}
                      {primaryUser && <span>担当: {primaryUser.name}</span>}
                      {contractCount > 0 && <span className="text-indigo-700">契約{contractCount}件</span>}
                    </div>
                    {customer.tags.length > 0 && (
                      <div className="flex gap-1 mt-1.5 flex-wrap">
                        {customer.tags.map(tag => (
                          <span key={tag} className="flex items-center gap-0.5 text-xs px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded-full">
                            <Tag className="w-2.5 h-2.5" />{tag}
                          </span>
                        ))}
                      </div>
                    )}
                    {customer.lastContactDate && (
                      <p className="text-xs text-gray-400 mt-1">最終接触: {customer.lastContactDate}</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 mt-2 pt-2 border-t border-gray-100" onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => onOpen(customer.id)}
                    className="flex-1 py-1.5 text-xs text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 text-center"
                  >
                    詳細を見る
                  </button>
                  {canEdit && customer.status === 'active' && (
                    <button
                      onClick={() => onEdit(customer.id)}
                      className="px-3 py-1.5 text-xs text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
                    >
                      編集
                    </button>
                  )}
                  {canDeactivate && customer.status === 'active' && (
                    <button
                      onClick={() => onDeactivate(customer.id)}
                      className="px-3 py-1.5 text-xs text-amber-600 border border-amber-200 rounded-lg hover:bg-amber-50"
                      aria-label={`${customer.name} を無効化`}
                    >
                      無効化
                    </button>
                  )}
                  {showDelete && (
                    <button
                      disabled={!canDel}
                      onClick={() => canDel && onDelete(customer.id)}
                      className={`px-3 py-1.5 text-xs border rounded-lg ${canDel ? 'text-red-600 border-red-200 hover:bg-red-50' : 'text-red-300 border-red-100 opacity-50 cursor-not-allowed'}`}
                      aria-label={`${customer.name} を削除`}
                      aria-disabled={!canDel}
                    >
                      削除
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
  );
}
