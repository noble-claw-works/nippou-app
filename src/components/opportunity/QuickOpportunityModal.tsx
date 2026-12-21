import { ActiveOpportunityNotice } from './ActiveOpportunityNotice';
import { useEffect, useRef, useState } from 'react';
import { ChannelSelect } from '../../pages/HouseholdBatchEntryPage/ChannelSelect';
import { X } from 'lucide-react';
import type { OpportunityStage, ProductCategory, ProposalProduct, ConfidenceUnified } from '../../types';
import { useAppStore } from '../../store';
import { STAGE_META } from './StageBadge';
import { CONFIDENCE_LABELS, CONFIDENCE_OPTIONS, DEFAULT_CONFIDENCE } from '../../utils/householdBatchEntry';
import { toggleTargetPerson, autoTitle } from '../../pages/NewOpportunityPage/newOpportunityDraft';
import { ProposalProductListEditor } from './ProposalProductListEditor';

// =====================================================
// QuickOpportunityModal — 新規案件作成モーダル
// 詳細画面と同じ作り方に揃える（担当者/対象者/提案商品/確度を追加）
// =====================================================

const INITIAL_STAGES: OpportunityStage[] = [
  'first_consult', 'lifeplan', 'proposed',
];

const PRODUCT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  life:      '生命保険',
  medical:   '医療保険',
  cancer:    'がん保険',
  income:    '就業不能保険',
  nursing:   '介護保険',
  savings:   '学資・貯蓄',
  auto:      '自動車保険',
  fire:      '火災保険',
  liability: '賠償責任保険',
  other:     'その他',
};

interface Props {
  householdId: string;
  householdName: string;
  onCreated: (opportunityId: string) => void;
  onClose: () => void;
}

export function QuickOpportunityModal({ householdId, householdName, onCreated, onClose }: Props) {
  const { addOpportunity, currentUserId, users, getPersonsByHousehold } = useAppStore();
  const persons = getPersonsByHousehold(householdId);

  const [manualTitle, setTitle] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [channelId, setChannelId] = useState('');
  const [channelOtherText, setChannelOtherText] = useState<string | undefined>(undefined);
  const [ownerId, setOwnerId] = useState(() =>
    users.some(u => u.id === currentUserId) ? currentUserId : (users[0]?.id ?? currentUserId)
  );
  const [stage, setStage] = useState<OpportunityStage>('first_consult');
  const [targetPersonIds, setTargetPersonIds] = useState<string[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [proposalProducts, setProposalProducts] = useState<ProposalProduct[]>([]);
  const [confidence, setConfidence] = useState<ConfidenceUnified | ''>(DEFAULT_CONFIDENCE);
  const [memo, setMemo] = useState('');
  const [error, setError] = useState('');
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) errorSummaryRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [error]);

  // W7: 案件名の自動入力（手入力後は上書きしない）
  const title = titleTouched ? manualTitle : autoTitle(householdName, categories);
  const allSelected = persons.length > 0 && persons.every(p => targetPersonIds.includes(p.id));

  const toggleCategory = (cat: ProductCategory) => {
    setCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const toggleTarget = (personId: string) => {
    setTargetPersonIds(prev => toggleTargetPerson(prev, personId, persons, householdName));
  };

  const handleSubmit = () => {
    // W10c: 不足を全部列挙し、先頭の欄へフォーカスする
    const issues: { field: string; message: string }[] = [];
    if (!title.trim()) issues.push({ field: 'quick-opp-title', message: '案件名は必須です' });
    if (!ownerId) issues.push({ field: 'quick-opp-owner', message: '担当者は必須です' });
    if (!confidence) issues.push({ field: 'quick-opp-confidence', message: '確度を選んでください' });
    if (!channelId || (channelId === 'ch_other' && !channelOtherText?.trim())) {
      issues.push({ field: 'quick-opp-channel', message: 'チャネルを選んでください' });
    }
    if (issues.length > 0) {
      setError(issues.map(i => i.message).join('／'));
      const el = document.getElementById(issues[0].field);
      const target = el && /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName)
        ? el
        : (el?.querySelector('select,input,button,textarea') as HTMLElement | null);
      target?.focus?.({ preventScroll: true });
      return;
    }
    // 提案商品の productCategory を検討カテゴリに併存（重複排除）
    const derivedCategories = Array.from(
      new Set<ProductCategory>([...categories, ...proposalProducts.map(p => p.productCategory)])
    );
    const opp = addOpportunity({
      householdId,
      ownerId,
      title: title.trim(),
      stage,
      status: 'open',
      targetPersonIds,
      productCategories: derivedCategories,
      proposalProducts,
      ...(confidence ? { confidence } : {}),
      channelId,
      ...(channelOtherText ? { channelOtherText } : {}),
      needsAnalysisDone: false,
      illustrationProvided: false,
      tags: [],
      memo: memo.trim(),
    });
    onCreated(opp.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b sticky top-0 bg-white z-10">
          <h2 className="font-semibold text-gray-800">🤝 新規案件を作成</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Household info */}
          <div className="text-sm text-gray-500">
            世帯: <span className="font-medium text-gray-800">{householdName}</span>
          </div>

          <ActiveOpportunityNotice
            householdId={householdId}
            draft={{
              targetPersonIds,
              insurers: proposalProducts.map(p => ({ insurerId: p.insurerId, insurer: p.insurer })),
            }}
            onNavigate={onClose}
          />

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              案件名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                error ? 'border-red-400' : 'border-gray-300'
              }`}
              id="quick-opp-title"
              placeholder="例: 田中家 生命保険 見直し"
              value={title}
              onChange={e => { setTitle(e.target.value); setTitleTouched(e.target.value !== ''); setError(''); }}
              autoFocus
            />
            {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
          </div>

          {/* Owner */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              担当者 <span className="text-red-500">*</span>
            </label>
            <select
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              id="quick-opp-owner"
              value={ownerId}
              onChange={e => { setOwnerId(e.target.value); setError(''); }}
            >
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>

          {/* Target persons */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-gray-700">対象者 (提案対象世帯員・複数可)</label>
              {persons.length > 0 && (
                <button
                  type="button"
                  data-testid="quick-target-all"
                  onClick={() => setTargetPersonIds(allSelected ? [] : persons.map(p => p.id))}
                  className="text-xs text-blue-600 hover:underline"
                >
                  {allSelected ? '全員を外す' : '全員を選ぶ'}
                </button>
              )}
            </div>
            {persons.length === 0 ? (
              <p className="text-xs text-gray-400">世帯員が登録されていません</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {persons.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleTarget(p.id)}
                    className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
                      targetPersonIds.includes(p.id)
                        ? 'bg-blue-100 border-blue-400 text-blue-700'
                        : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Initial stage */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">初期ステージ</label>
            <div className="grid grid-cols-2 gap-2">
              {INITIAL_STAGES.map(s => {
                const meta = STAGE_META[s];
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStage(s)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm border transition-colors ${
                      stage === s
                        ? 'border-blue-500 bg-blue-50 text-blue-700 font-medium'
                        : 'border-gray-200 hover:border-gray-300 text-gray-600'
                    }`}
                  >
                    <span>{meta.emoji}</span>
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Confidence */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">確度 <span className="text-red-500">*</span></label>
            <select
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              id="quick-opp-confidence"
              value={confidence}
              onChange={e => setConfidence(e.target.value as ConfidenceUnified | '')}
            >
              <option value="">（選択してください）</option>
              {CONFIDENCE_OPTIONS.map(c => (
                <option key={c} value={c}>{CONFIDENCE_LABELS[c]}</option>
              ))}
            </select>
          </div>

          {/* Channel */}
          <div id="quick-opp-channel">
            <label className="block text-sm font-medium text-gray-700 mb-1">チャネル <span className="text-red-500">*</span></label>
            <ChannelSelect
              channelId={channelId || undefined}
              otherText={channelOtherText}
              onChange={(id, other) => { setChannelId(id); setChannelOtherText(other || undefined); setError(''); }}
            />
          </div>

          {/* Product categories */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">検討カテゴリ (複数可)</label>
            <div className="flex flex-wrap gap-2">
              {(Object.entries(PRODUCT_CATEGORY_LABELS) as [ProductCategory, string][]).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
                    categories.includes(cat)
                      ? 'bg-indigo-100 border-indigo-400 text-indigo-700'
                      : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Proposal products */}
          <ProposalProductListEditor
            householdId={householdId}
            products={proposalProducts}
            onChange={setProposalProducts}
          />

          {/* Memo */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">メモ (任意)</label>
            <textarea
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={2}
              placeholder="案件メモ"
              value={memo}
              onChange={e => setMemo(e.target.value)}
            />
          </div>
        </div>

        {/* W10b: 作成ボタンの近くにエラー要約 */}
        <div
          ref={errorSummaryRef}
          role="alert"
          aria-live="assertive"
          data-testid="quick-opp-error-summary"
          className={error ? 'mx-5 mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700' : 'sr-only'}
        >
          {error ? '作成できません: ' + error : ''}
        </div>

        {/* Footer */}
        <div className="flex gap-2 justify-end px-5 pb-4 sticky bottom-0 bg-white border-t pt-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="px-4 py-2 text-sm text-white bg-blue-500 hover:bg-blue-600 rounded-lg"
          >
            作成して選択
          </button>
        </div>
      </div>
    </div>
  );
}
