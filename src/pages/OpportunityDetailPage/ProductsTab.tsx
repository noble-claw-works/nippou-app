import { Plus, Edit2, Trash2, CheckSquare, Square } from "lucide-react";
import type { Opportunity, Person, ProposalProduct } from "../../types";
import { PRODUCT_CATEGORY_LABELS } from "./constants";
import { ProductDatesSummary } from "../../components/opportunity/ProductDatesSummary";
import { premiumLabel, totalFirstYearCommission } from "../../components/opportunity/proposalProductMeta";
import { contractorDisplayName, insuredDisplayName } from "../../utils/proposalPartyName";
import { isProductLocked } from "../../utils/productLock";
import { useAppStore } from "../../store";
import { formatPremiumTotal, sumLumpSumPremium } from "../../utils/premiumTotal";

interface ProductsTabProps {
  opp: Opportunity;
  persons: Person[];
  onAdd: () => void;
  onEdit: (product: ProposalProduct) => void;
  onDelete: (productId: string) => void;
  onToggleTask?: (taskId: string, done: boolean) => void;
}

export function ProductsTab({
  opp,
  persons,
  onAdd,
  onEdit,
  onDelete,
  onToggleTask,
}: ProductsTabProps) {
  const currentRole = useAppStore((s) => s.currentRole);
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-gray-800">提案商品一覧</h2>
        <button
          onClick={onAdd}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600"
        >
          <Plus className="w-4 h-4" />
          追加
        </button>
      </div>

      {opp.proposalProducts.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-4">
          提案商品が登録されていません
        </p>
      ) : (
        <div className="space-y-3">
          <div className="text-sm text-gray-700" data-testid="pp-total-commission">
            初年度手数料 合計: ¥{totalFirstYearCommission(opp.proposalProducts).toLocaleString()}
          </div>
          {opp.proposalProducts.map((pp) => {
            const person = insuredDisplayName(pp, persons);
            const contractor = contractorDisplayName(pp, persons);
            const productTasks = (opp.tasks ?? []).filter(
              (t) => t.scope === "product" && t.productId === pp.id,
            );

            return (
              <div
                key={pp.id}
                className="border border-gray-200 rounded-lg p-4"
              >
                {/* カードヘッダー: 編集/削除アイコン */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded">
                      {PRODUCT_CATEGORY_LABELS[pp.productCategory] ??
                        pp.productCategory}
                    </span>
                    <span className="font-medium text-gray-800">
                      {pp.productName}
                    </span>
                  </div>
                  <div className="flex gap-1 ml-2 shrink-0">
                    {pp.stage !== "lost" && (
                      <button
                        type="button"
                        onClick={() => onEdit(pp)}
                        aria-label={`${pp.productName}を編集`}
                        className="p-1.5 text-gray-400 hover:text-blue-500 rounded"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => onDelete(pp.id)}
                      disabled={isProductLocked(opp, pp, currentRole)}
                      title={isProductLocked(opp, pp, currentRole) ? "成立済み（契約発行済み）の提案商品は削除できません（解除は管理者のみ）" : "この提案商品を削除"}
                      aria-label="提案商品を削除"
                      data-testid="pp-delete"
                      className="p-1.5 text-gray-400 hover:text-red-500 rounded disabled:opacity-40 disabled:hover:text-gray-400 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 縦積み: 上=基本情報、下=付帯タスク（3ペインの狭い列で2列にすると1文字ずつ折り返すため・KPT3 S3-2） */}
                <div className="grid grid-cols-1 gap-3" data-testid="pp-body">
                  {/* 左列: 基本情報 + 商品ごとの日付 */}
                  <div className="space-y-1.5">
                    <div className="text-sm text-gray-500">
                      {pp.insurer}
                      {person && (
                        <span> / 被保険者: {person}</span>
                      )}
                      {contractor && (
                        <span> / 契約者: {contractor}</span>
                      )}
                    </div>
                    <div className="text-sm font-medium text-gray-700">
                      {pp.isDraft === true ? (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-xs">保険料未確定</span>
                      ) : (
                        premiumLabel(pp)
                      )}
                      {pp.firstYearCommission != null && (
                        <span className="text-gray-500 font-normal" data-testid="pp-commission">
                          {" "}
                          / 初年度手数料: ¥{pp.firstYearCommission.toLocaleString()}
                        </span>
                      )}
                      {pp.faceAmount && (
                        <span className="text-gray-500 font-normal">
                          {" "}
                          / 保険金額: ¥{pp.faceAmount.toLocaleString()}
                        </span>
                      )}
                    </div>
                    {pp.memo && (
                      <div className="text-xs text-gray-400">{pp.memo}</div>
                    )}
                    {/* 契約予定日・契約日・成立日（商品ごと・編集は✎から） */}
                    <ProductDatesSummary pp={pp} />
                  </div>

                  {/* 下段: 商品付帯タスク */}
                  {productTasks.length > 0 && (
                    <div className="border-t border-gray-100 pt-2" data-testid="pp-tasks">
                      <div className="text-xs font-medium text-gray-500 mb-1.5">
                        商品付帯タスク
                      </div>
                      <div className="space-y-1">
                        {productTasks.map((task) => (
                          <div
                            key={task.id}
                            className="flex items-center gap-2 text-sm"
                          >
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={task.done}
                              aria-label={`${task.title}を完了にする`}
                              onClick={() =>
                                onToggleTask?.(task.id, !task.done)
                              }
                              className="shrink-0 text-gray-500 hover:text-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-400 rounded"
                            >
                              {task.done ? (
                                <CheckSquare className="w-4 h-4 text-green-500" />
                              ) : (
                                <Square className="w-4 h-4" />
                              )}
                            </button>
                            <span
                              className={`flex-1 min-w-0 break-words ${
                                task.done
                                  ? "line-through text-gray-400"
                                  : "text-gray-700"
                              }`}
                            >
                              {task.title}
                            </span>
                            {task.dueDate && (
                              <span className="shrink-0 whitespace-nowrap text-xs text-gray-600" title="タスクの期限（自動作成時は作成日からの既定日数）">
                                期限 {task.dueDate}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {(!!opp.totalMonthlyPremium || sumLumpSumPremium(opp.proposalProducts ?? []) > 0) && (
            <div data-testid="products-premium-total" className="border-t pt-3 text-sm font-medium text-gray-700 text-right">
              {formatPremiumTotal(opp.proposalProducts ?? [])}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
