// OpportunityDetailPage.tsx — 商談案件詳細（3列構造: 左本文 / 中タスク / 右活動履歴）
// ① 3列構造化: 左本文(flex-1) + 中タスク(aside w-72) + 右活動履歴(aside w-80)
// ④ 概要/提案商品を統合: タブは「概要」のみ（提案商品を概要タブ内に移動）、タスクタブ廃止
import { useState } from "react";
import { issuedPoliciesTabLabel } from "./OpportunityDetailPage/constants";
import { useParams, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useAppStore } from "../store";
import type { ProposalProduct } from "../types";
import { ProposalProductEditModal } from "../components/opportunity/ProposalProductEditModal";
import { QuickPolicyIssueModal } from "../components/policy/QuickPolicyIssueModal";
import { OverviewTab } from "./OpportunityDetailPage/OverviewTab";
import { ProductsTab } from "./OpportunityDetailPage/ProductsTab";
import { isProductLocked } from "../utils/productLock";
import { ProposalsTab } from "./OpportunityDetailPage/ProposalsTab";
import { IssuedPoliciesTab } from "./OpportunityDetailPage/IssuedPoliciesTab";
import { OpportunityReportModal } from "../components/opportunityReport/OpportunityReportModal";
import { collectOpportunityActivities } from "../utils/opportunityActivities";
import { OpportunityHeaderCard } from "./OpportunityDetailPage/OpportunityHeaderCard";
import {
  OpportunityTasksMobile,
  OpportunityTasksAside,
} from "./OpportunityDetailPage/OpportunityTasksPanel";
import {
  OpportunityActivityMobile,
  OpportunityActivityAside,
} from "./OpportunityDetailPage/OpportunityActivityPanels";

// ④: タスクタブを外したタブ定義
type Tab = "overview" | "proposals" | "issued_policies";

export function OpportunityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const {
    opportunities,
    customers,
    users,
    reports,
    policies,
    updateOpportunity,
    deleteOpportunity,
    getPersonsByHousehold,
    addProposalRound,
    updateProposalRound,
    deleteProposalRound,
    addOppTask,
    updateOppTask,
    removeOppTask,
    toggleOppTaskDone,
  } = useAppStore();

  const opp = opportunities.find((o) => o.id === id);
  const [tab, setTab] = useState<Tab>("overview");
  const [editingStage, setEditingStage] = useState(false);
  const [editProduct, setEditProduct] = useState<
    ProposalProduct | null | undefined
  >(undefined);
  const [editingFields, setEditingFields] = useState(false);
  const [fieldDraft, setFieldDraft] = useState<Record<string, string>>({});
  const [showQuickIssue, setShowQuickIssue] = useState(false);

  // W8: 「活動を記録」モーダルの開閉は URL クエリ ?record=new|<reportId> で持つ
  // （ブラウザの戻る/進む・リロード・リンク共有で状態が保てる）
  const recordParam = searchParams.get("record");
  const openRecord = (reportId: string) => {
    navigate(
      { pathname: location.pathname, search: `?record=${encodeURIComponent(reportId)}` },
      { state: { recordModal: true } },
    );
  };
  const closeRecord = () => {
    // 自分で開いた場合は履歴を一つ戻す（積み直さない）。直リンク/リロード後は record だけ外して置換
    if ((location.state as { recordModal?: boolean } | null)?.recordModal) {
      navigate(-1);
    } else {
      const next = new URLSearchParams(searchParams);
      next.delete("record");
      const qs = next.toString();
      navigate(
        { pathname: location.pathname, search: qs ? `?${qs}` : "" },
        { replace: true },
      );
    }
  };

  if (!opp) {
    return (
      <div className="p-6 text-center text-gray-500">
        <p>案件が見つかりません</p>
        <button
          onClick={() => navigate("/opportunities")}
          className="mt-2 text-blue-500 hover:underline text-sm"
        >
          一覧に戻る
        </button>
      </div>
    );
  }

  const household = customers.find((c) => c.id === opp.householdId);
  const persons = getPersonsByHousehold(opp.householdId);
  const owner = users.find((u) => u.id === opp.ownerId);
  const issuedPolicies = policies.filter(
    (p) => p.sourceOpportunityId === opp.id,
  );
  const relatedBlocks = collectOpportunityActivities(reports, id);

  const handleDeleteProduct = (productId: string) => {
    const target = opp.proposalProducts.find((p) => p.id === productId);
    if (target && isProductLocked(opp, target)) return;
    if (!window.confirm(`提案商品「${target?.productName ?? ""}」を削除します。よろしいですか？`)) return;
    const products = opp.proposalProducts.filter((p) => p.id !== productId);
    const total = products.reduce((s, p) => s + p.monthlyPremium, 0);
    updateOpportunity(id!, {
      proposalProducts: products,
      productCategories: [...new Set(products.map((p) => p.productCategory))],
      totalMonthlyPremium: total > 0 ? total : undefined,
    });
  };

  const handleSaveProduct = (product: ProposalProduct) => {
    const existing = opp.proposalProducts.find((p) => p.id === product.id);
    const products = existing
      ? opp.proposalProducts.map((p) => (p.id === product.id ? product : p))
      : [...opp.proposalProducts, product];
    const total = products.reduce((s, p) => s + p.monthlyPremium, 0);
    updateOpportunity(id!, {
      proposalProducts: products,
      productCategories: [...new Set(products.map((p) => p.productCategory))],
      totalMonthlyPremium: total > 0 ? total : undefined,
    });
    setEditProduct(undefined);
  };

  const handleDelete = () => {
    if (!confirm("この案件を削除しますか？")) return;
    deleteOpportunity(id!);
    navigate("/opportunities");
  };

  const startEditFields = () => {
    setFieldDraft({
      nextAction: opp.nextAction ?? "",
      nextActionDate: opp.nextActionDate ?? "",
      expectedCloseDate: opp.expectedCloseDate ?? "",
      memo: opp.memo,
      channelId: opp.channelId ?? "", channelOtherText: opp.channelOtherText ?? "",
    });
    setEditingFields(true);
  };

  const handleSaveFields = () => {
    updateOpportunity(id!, {
      nextAction: fieldDraft.nextAction ?? opp.nextAction,
      nextActionDate: fieldDraft.nextActionDate ?? opp.nextActionDate,
      expectedCloseDate: fieldDraft.expectedCloseDate ?? opp.expectedCloseDate,
      memo: fieldDraft.memo ?? opp.memo,
      channelId:
        fieldDraft.channelId === undefined
          ? opp.channelId
          : fieldDraft.channelId || undefined,
      channelOtherText: fieldDraft.channelId === undefined ? opp.channelOtherText : fieldDraft.channelOtherText?.trim() || undefined,
    });
    setEditingFields(false);
    setFieldDraft({});
  };


  const proposals = opp.proposals ?? [];

  // ④: タブ定義（タスク・提案商品タブを除外）
  const TABS: { key: Tab; label: string }[] = [
    { key: "overview", label: "📊 概要" },
  ];
  if (proposals.length > 0)
    TABS.push({ key: "proposals", label: `📝 提案履歴 (${proposals.length})` });
  TABS.push({
    key: "issued_policies",
    label: issuedPoliciesTabLabel(
      issuedPolicies.length,
      opp.proposalProducts.length,
    ),
  });
  const activeTab: Tab = TABS.some((t) => t.key === tab) ? tab : "overview";

  const tasksPanelProps = {
    opp,
    users,
    opportunityId: id!,
    onToggleTask: toggleOppTaskDone,
    onAddTask: addOppTask,
    onUpdateTask: updateOppTask,
    onRemoveTask: removeOppTask,
  };

  return (
    <div className="flex h-full min-h-0">
      {/* ─── 左カラム: 本文 ─── */}
      <div className="flex-1 min-w-0 overflow-y-auto">
        <div className="p-4 max-w-4xl mx-auto">
          <button
            onClick={() => navigate("/opportunities")}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
          >
            <ChevronLeft className="w-4 h-4" /> 商談一覧
          </button>

          {/* Header */}
          <OpportunityHeaderCard
            opp={opp}
            household={household}
            owner={owner}
            editingStage={editingStage}
            onToggleEditingStage={() => setEditingStage((v) => !v)}
            onCloseStageSelector={() => setEditingStage(false)}
            onShowQuickIssue={() => setShowQuickIssue(true)}
            onDelete={handleDelete}
          />

          {/* ④: タブ（タスク・提案商品を除外した縮小版） */}
          <div className="border-b border-gray-200 mb-4">
            <div className="flex gap-0 overflow-x-auto">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`px-4 py-2.5 text-sm whitespace-nowrap border-b-2 transition-colors ${
                    activeTab === t.key
                      ? "border-blue-500 text-blue-600 font-medium"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {activeTab === "overview" && (
            <div className="space-y-4">
              {/* 概要（基本情報） */}
              <OverviewTab
                opp={opp}
                editingFields={editingFields}
                fieldDraft={fieldDraft}
                onToggleEdit={startEditFields}
                onSaveFields={handleSaveFields}
                onFieldDraftChange={(patch) =>
                  setFieldDraft((prev) => ({ ...prev, ...patch }))
                }
                onUpdateOpportunity={(oppId, patch) =>
                  updateOpportunity(oppId, patch)
                }
              />
              {/* ④: 提案商品を概要タブ下部に統合表示 */}
              <ProductsTab
                opp={opp}
                persons={persons}
                onAdd={() => setEditProduct(null)}
                onEdit={(pp) => setEditProduct(pp)}
                onDelete={handleDeleteProduct}
                onToggleTask={(taskId, done) =>
                  toggleOppTaskDone(id!, taskId, done)
                }
              />
            </div>
          )}
          {activeTab === "proposals" && (
            <ProposalsTab
              opp={opp}
              onAdd={(data) => addProposalRound(id!, data)}
              onUpdate={(roundId, data) =>
                updateProposalRound(id!, roundId, data)
              }
              onDelete={(roundId) => deleteProposalRound(id!, roundId)}
            />
          )}
          {activeTab === "issued_policies" && (
            <IssuedPoliciesTab
              opp={opp}
              issuedPolicies={issuedPolicies}
              showQuickIssue={showQuickIssue}
              onShowQuickIssue={() => setShowQuickIssue(true)}
              onCloseQuickIssue={() => setShowQuickIssue(false)}
            />
          )}

          {/* Product edit modal */}
          {editProduct !== undefined && (
            <ProposalProductEditModal
              product={editProduct ?? undefined}
              opportunityId={id!}
              householdId={opp.householdId}
              onClose={() => setEditProduct(undefined)}
              onSave={handleSaveProduct}
            />
          )}
          {showQuickIssue && activeTab !== "issued_policies" && (
            <QuickPolicyIssueModal
              opportunity={opp}
              onClose={() => setShowQuickIssue(false)}
            />
          )}

          <OpportunityTasksMobile {...tasksPanelProps} />

          <OpportunityActivityMobile
            opportunityId={opp.id}
            blocks={relatedBlocks}
            openRecord={openRecord}
          />
        </div>
      </div>

      {/* ─── ① 中央カラム: タスク (lg以上) ─── */}
      <OpportunityTasksAside {...tasksPanelProps} />

      {/* ─── ① 右カラム: 活動履歴 (lg以上) ─── */}
      <OpportunityActivityAside
        opportunityId={opp.id}
        blocks={relatedBlocks}
        openRecord={openRecord}
      />
      {recordParam && (
        <OpportunityReportModal
          key={recordParam}
          opportunityId={opp.id}
          reportId={recordParam === "new" ? undefined : recordParam}
          onClose={closeRecord}
        />
      )}
    </div>
  );
}

