import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProposalProduct } from '../types';
import { UnsavedProductDialog } from './NewOpportunityPage/UnsavedProductDialog';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAppStore } from '../store';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { PaneShell } from './NewOpportunityPage/PaneShell';
import { HouseholdPickPane } from './NewOpportunityPage/HouseholdPickPane';
import { OpportunityDraftPane } from './NewOpportunityPage/OpportunityDraftPane';
import { ProposalProductsPane } from './NewOpportunityPage/ProposalProductsPane';
import { useLeaveGuard } from './NewOpportunityPage/useLeaveGuard';
import { useNewOpportunityDraft } from './NewOpportunityPage/useNewOpportunityDraft';
import { useHouseholdSelection, resolveInitialHouseholdId } from './NewOpportunityPage/useHouseholdSelection';
import { buildOpportunityInput, pruneDraftToHousehold, resolveDefaultOwnerId, validateDraftAll, joinDraftIssues, focusDraftField, type DraftIssueField } from './NewOpportunityPage/newOpportunityDraft';

// =====================================================
// NewOpportunityPage — 新規案件(商談)作成の専用フルページ（3ペイン）
// 11/08 指示書 design.md: ①世帯 → ②案件 → ③提案商品 を 1 画面で横に並べる（スマホは縦）。
// ルート:
//   /opportunities/new                       … 世帯未選択で入る導線（①で世帯選択）
//   /households/:customerId/opportunities/new … 世帯確定済みで入る導線
//   ?householdId= でも世帯指定可。選択を変えても URL は変えない
// =====================================================

const PANE2_HEADING_ID = 'new-opp-pane-2';

export function NewOpportunityPage() {
  const { customerId } = useParams<{ customerId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { customers, users, currentUserId, addOpportunity } = useAppStore();

  const activeIds = customers.filter(c => c.status === 'active').map(c => c.id);
  const initialId = resolveInitialHouseholdId(customerId, searchParams.get('householdId'), activeIds);

  const defaultOwnerId = resolveDefaultOwnerId(currentUserId, users);
  const { draft, setDraft, update, reset, isDirty, error, setError } = useNewOpportunityDraft(defaultOwnerId);

  // 未入力のまま世帯を替えたら、前の世帯の対象者だけ外す
  const clearTargets = useCallback(() => update({ targetPersonIds: [] }), [update]);
  const selection = useHouseholdSelection({ initialId, isDirty, resetDraft: reset, onSwitched: clearTargets });
  const householdId = selection.householdId;

  // D8: 世帯が変わったら、その世帯に属さない対象者・商品の被保険者/契約者を外す
  const persons = useAppStore(s => s.persons);
  useEffect(() => {
    const ids = persons.filter(p => p.householdId === householdId).map(p => p.id);
    setDraft(prev => pruneDraftToHousehold(prev, ids));
  }, [householdId, persons, setDraft]);

  // スマホでは世帯を選んだら②の見出しまでスクロール
  const scrollToPane2 = () => {
    if (typeof window === 'undefined' || window.matchMedia?.('(min-width: 1024px)').matches) return;
    window.setTimeout(() => {
      document.getElementById(PANE2_HEADING_ID)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }, 0);
  };
  const handleSelect = (id: string) => {
    if (selection.requestSelect(id).switched) scrollToPane2();
  };
  const handleCreated = (id: string) => {
    selection.selectCreated(id);
  };
  const handleConfirmSwitch = () => {
    if (selection.confirmSwitch().switched) scrollToPane2();
  };

  // F2: 入力がある状態で戻る/キャンセルを押したら確認する
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  // 遷移先（null = 一つ前へ戻る）。左メニュー等のリンクで離れる時はその先へ
  const [leaveTarget, setLeaveTarget] = useState<string | null>(null);
  // r6b: 提案商品フォームを開いて入力中（未追加）でも確認する
  const hasUnsaved = () => isDirty || !!pendingSaveRef.current;
  const requestLeave = () => {
    if (hasUnsaved()) { setLeaveTarget(null); setLeaveConfirmOpen(true); }
    else guard.goBack();
  };
  // r6-2: 左メニューなど画面外のリンク・再読込・タブ閉じでも同じ条件で確認する
  const guard = useLeaveGuard(hasUnsaved, to => { setLeaveTarget(to); setLeaveConfirmOpen(true); });

  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const firstIssueFieldRef = useRef<DraftIssueField | undefined>(undefined);
  useEffect(() => {
    if (!error) return;
    errorSummaryRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    focusDraftField(firstIssueFieldRef.current ?? 'title');
  }, [error]);

  const canSubmit = !!householdId && draft.title.trim() !== '' && !!draft.ownerId;
  // D-2: 提案商品フォームが開いたまま（未保存）なら確認してから作成する
  const pendingSaveRef = useRef<(() => ProposalProduct[] | null) | null>(null);
  const [unsavedOpen, setUnsavedOpen] = useState(false);
  const create = (products: ProposalProduct[]) => {
    const opp = addOpportunity(buildOpportunityInput({ ...draft, proposalProducts: products }, householdId));
    navigate(`/opportunities/${opp.id}`);
  };
  const handleSubmit = () => {
    const issues = validateDraftAll(draft, householdId);
    if (issues.length > 0) {
      firstIssueFieldRef.current = issues[0].field;
      setError(joinDraftIssues(issues));
      focusDraftField(issues[0].field);
      return;
    }
    if (pendingSaveRef.current) {
      setUnsavedOpen(true);
      return;
    }
    create(draft.proposalProducts);
  };
  const handleSaveAndCreate = () => {
    setUnsavedOpen(false);
    const next = pendingSaveRef.current?.();
    if (!next) {
      setError('提案商品の入力に不足があります。赤い欄を直してください');
      return;
    }
    create(next);
  };

  return (
    <div className="p-4 pb-24 lg:pb-4 max-w-[1440px] mx-auto">
      <button
        type="button"
        onClick={requestLeave}
        className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-3"
      >
        <ArrowLeft className="w-4 h-4" /> 戻る
      </button>
      <h1 className="text-xl font-bold text-gray-900 mb-3">🤝 新規案件を作成</h1>

      <div className="grid grid-cols-1 gap-4 lg:gap-0 lg:grid-cols-[300px_420px_minmax(0,1fr)] lg:h-[calc(100vh-13rem)] lg:min-h-[480px] lg:bg-white lg:border lg:border-gray-200 lg:rounded-lg lg:overflow-hidden">
        <PaneShell no={1} title="世帯">
          <HouseholdPickPane
            selectedId={householdId}
            onSelect={handleSelect}
            onCreated={handleCreated}
            justCreatedId={selection.justCreatedId}
          />
        </PaneShell>

        <PaneShell
          no={2}
          title="案件"
          headingId={PANE2_HEADING_ID}
          disabled={!householdId}
          disabledHint="← 世帯を選ぶか、新規世帯を登録してください"
        >
          <OpportunityDraftPane householdId={householdId} draft={draft} onChange={update} error={error} />
        </PaneShell>

        <PaneShell
          no={3}
          title="提案商品"
          disabled={!householdId}
          disabledHint="← 案件を入力すると、提案商品を追加できます"
        >
          <ProposalProductsPane
            householdId={householdId}
            products={draft.proposalProducts}
            onChange={products => update({ proposalProducts: products })}
            pendingSaveRef={pendingSaveRef}
          />
        </PaneShell>
      </div>

      <div className="fixed lg:sticky bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 px-4 py-3 lg:mt-3 lg:px-0">
        {/* W10b: 作成ボタンの近くにエラー要約（読み上げ・スクロール・案件名へフォーカス） */}
        <div
          ref={errorSummaryRef}
          role="alert"
          aria-live="assertive"
          data-testid="create-error-summary"
          className={error ? 'mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700' : 'sr-only'}
        >
          {error ? '作成できません: ' + error : ''}
        </div>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={requestLeave}
            className="px-5 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="px-5 py-2 text-sm text-white bg-blue-500 hover:bg-blue-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            作成する
          </button>
        </div>
      </div>

      <UnsavedProductDialog
        open={unsavedOpen}
        onSaveAndCreate={handleSaveAndCreate}
        onDiscardAndCreate={() => { setUnsavedOpen(false); create(draft.proposalProducts); }}
        onBack={() => setUnsavedOpen(false)}
      />

      <ConfirmDialog
        open={leaveConfirmOpen}
        title="入力を破棄しますか？"
        message="入力中の内容は保存されません"
        confirmLabel="破棄して戻る"
        confirmVariant="danger"
        onConfirm={() => { setLeaveConfirmOpen(false); if (leaveTarget) { const to = leaveTarget; guard.leaveTo(() => navigate(to)); } else guard.goBack(); }}
        onClose={() => setLeaveConfirmOpen(false)}
      />

      <ConfirmDialog
        open={selection.pendingId !== null}
        title="世帯を切り替えますか？"
        message="入力中の対象者・提案商品は消えます（手で入力した案件名は残ります）"
        confirmLabel="切り替える"
        confirmVariant="danger"
        onConfirm={handleConfirmSwitch}
        onClose={selection.cancelSwitch}
      />
    </div>
  );
}
