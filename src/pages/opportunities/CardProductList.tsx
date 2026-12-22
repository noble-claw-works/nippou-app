// CardProductList.tsx — 案件カードの商品一覧（常時表示）と商品ごとの行（#305）
// 構造: 案件 ＞ 商品（常に開いている）＞ タスク（商品ごとに開閉・既定は閉）。
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { Opportunity, ProposalProduct, Task, User } from "../../types";
import { INSURER_KIND_LABELS, insurerKindForCategory } from "../../utils/insurerMatch";
import { productDateFields, productDate } from "../../utils/productDates";
import { PRODUCT_CATEGORY_LABELS } from "./constants";
import { TaskListPreview } from "./TaskListPreview";

interface Props {
  opp: Opportunity;
  users?: User[];
  onNavigate: (id: string) => void;
  onToggleTask?: (oppId: string, taskId: string, done: boolean) => void;
}

/** 商品の日付のうち最も進んだもの（成立 > 契約 > 契約予定）。無ければ undefined */
function latestProductDate(pp: ProposalProduct): { label: string; value: string } | undefined {
  for (const f of [...productDateFields([pp.productCategory])].reverse()) {
    const v = productDate(pp, f.key);
    if (v) return { label: f.label, value: v };
  }
  return undefined;
}

function premiumText(pp: ProposalProduct): string | undefined {
  if (pp.paymentMode === "annual" && pp.annualPremium) return `¥${pp.annualPremium.toLocaleString()}/年`;
  if (pp.paymentMode === "lump" && pp.lumpSumPremium) return `¥${pp.lumpSumPremium.toLocaleString()}（一時払）`;
  if (pp.monthlyPremium > 0) return `¥${pp.monthlyPremium.toLocaleString()}/月`;
  return undefined;
}

const toggleCls =
  "flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors px-2 py-0.5 rounded";

function ProductRow({ pp, opp, tasks, users, onNavigate, onToggleTask }: Props & { pp: ProposalProduct; tasks: Task[] }) {
  const [open, setOpen] = useState(false);
  const kind = insurerKindForCategory(pp.productCategory);
  const cat = PRODUCT_CATEGORY_LABELS[pp.productCategory] as string | undefined;
  const prem = premiumText(pp);
  const date = latestProductDate(pp);
  const doneCount = tasks.filter((t) => t.done).length;
  return (
    <li className="px-3 py-2 border-b border-gray-100 last:border-b-0" data-testid={`card-product-${pp.id}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs min-w-0">
        <span className="font-medium text-gray-800 break-words min-w-0">{pp.productName}</span>
        {kind && <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">{INSURER_KIND_LABELS[kind]}</span>}
        {cat && <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">{cat}</span>}
        {prem && <span className="text-gray-700 whitespace-nowrap">{prem}</span>}
        {date && (
          <span className="text-gray-500 whitespace-nowrap" data-testid={`card-product-date-${pp.id}`}>
            {date.label} {date.value}
          </span>
        )}
        <span className="ml-auto">
          {tasks.length === 0 ? (
            <span className="text-gray-400">タスクなし</span>
          ) : (
            <button
              type="button"
              aria-expanded={open}
              aria-label={`${pp.productName}のタスク ${doneCount}/${tasks.length}`}
              data-testid={`card-product-tasks-toggle-${pp.id}`}
              onClick={(e) => {
                e.stopPropagation();
                setOpen((v) => !v);
              }}
              className={toggleCls}
            >
              タスク {doneCount}/{tasks.length}
              <span className="sr-only">{open ? "を閉じる" : "を見る"}</span>
              {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}
        </span>
      </div>
      {open && tasks.length > 0 && (
        <div className="mt-1 border border-gray-100 rounded" data-testid={`card-product-tasklist-${pp.id}`}>
          <TaskListPreview
            tasks={tasks}
            users={users}
            onNavigate={() => onNavigate(opp.id)}
            onToggle={onToggleTask ? (taskId, done) => onToggleTask(opp.id, taskId, done) : undefined}
          />
        </div>
      )}
    </li>
  );
}

export function CardProductList(props: Props) {
  const { opp } = props;
  const products = opp.proposalProducts ?? [];
  return (
    <div className="col-span-2 min-w-0" data-testid="opp-card-product-accordion">
      <span className="text-gray-400">
        商品（<span className="text-gray-700">{products.length}件</span>）
      </span>
      <ul
        className="mt-1 bg-gray-50 border border-gray-100 rounded-lg"
        data-testid="opp-card-product"
        onClick={(e) => e.stopPropagation()}
      >
        {products.map((pp) => (
          <ProductRow
            key={pp.id}
            {...props}
            pp={pp}
            tasks={(opp.tasks ?? []).filter((t) => t.scope === "product" && t.productId === pp.id)}
          />
        ))}
      </ul>
    </div>
  );
}