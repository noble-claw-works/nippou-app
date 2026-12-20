// OpportunityDraftPane.tsx — 新規案件作成②ペイン: 案件の基本項目（11/08 指示書 design.md §1.5）
// 3ペイン化前の旧フォームの入力欄から提案商品とボタンを除いたもの。値は下書き（useNewOpportunityDraft）に持つ。

import { ActiveOpportunityNotice } from '../../components/opportunity/ActiveOpportunityNotice';
import { useEffect } from 'react';
import { ChannelSelect } from '../HouseholdBatchEntryPage/ChannelSelect';
import type { ConfidenceUnified, ProductCategory } from '../../types';
import { useAppStore } from '../../store';
import { STAGE_META } from '../../components/opportunity/StageBadge';
import { CONFIDENCE_LABELS, CONFIDENCE_OPTIONS } from '../../utils/householdBatchEntry';
import { PRODUCT_CATEGORY_LABELS } from '../../components/opportunity/proposalProductMeta';
import { DateInput } from '../../components/common/DateInput';
import { STAGE_MILESTONE_KEY, STAGE_ORDER_7, TAB_META } from '../../utils/opportunityStage';
import { INITIAL_STAGES, SAME_DAY_STAGES_HINT, priorStageDate, toggleIn, applyHouseholdChannelDefault, applyAutoTitle, toggleTargetPerson, type OpportunityDraft } from './newOpportunityDraft';

interface Props {
  householdId: string;
  draft: OpportunityDraft;
  onChange: (patch: Partial<OpportunityDraft>) => void;
  error: string;
}

const LABEL = 'block text-sm font-medium text-gray-700 mb-1';
const INPUT = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

function chipCls(on: boolean, color: 'blue' | 'indigo') {
  if (!on) return 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300';
  return color === 'blue' ? 'bg-blue-100 border-blue-400 text-blue-700' : 'bg-indigo-100 border-indigo-400 text-indigo-700';
}

export function OpportunityDraftPane({ householdId, draft, onChange, error }: Props) {
  const { users, customers, getPersonsByHousehold } = useAppStore();
  const household = customers.find(c => c.id === householdId);
  const persons = householdId ? getPersonsByHousehold(householdId) : [];

  // 世帯を選んだら世帯の channelId を既定値に（手動変更済みなら上書きしない）
  const householdChannelId = household?.channelId;
  useEffect(() => {
    if (draft.channelTouched) return;
    const next = applyHouseholdChannelDefault(draft, householdChannelId);
    if (next !== draft) onChange({ channelId: next.channelId });
    // 理由: draft/onChange を依存に入れると自分の onChange で再実行され、手動変更値を上書きし得るため、トリガ値のみ指定
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [householdId, householdChannelId, draft.channelTouched]);

  // W7: 案件名の自動入力（世帯・検討カテゴリから。手入力後は上書きしない）
  useEffect(() => {
    const next = applyAutoTitle(draft, household?.name);
    if (next !== draft) onChange({ title: next.title });
    // 理由: 同上（世帯名・カテゴリ・手入力フラグ変化時のみ自動入力。draft/onChange は意図的に除外）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [household?.name, draft.categories, draft.titleTouched]);

  const allSelected = persons.length > 0 && persons.every(p => draft.targetPersonIds.includes(p.id));

  return (
    <div className="p-4 space-y-4">
      <p className="text-sm text-gray-600">
        世帯: <span className="font-medium text-gray-800">{household?.name ?? '（未選択）'}</span>
      </p>

      <ActiveOpportunityNotice
        householdId={householdId}
        draft={{
          targetPersonIds: draft.targetPersonIds,
          insurers: draft.proposalProducts.map(p => ({ insurerId: p.insurerId, insurer: p.insurer })),
        }}
      />

      <div>
        <label htmlFor="no-title" className={LABEL}>
          案件名 <span className="text-red-500">*</span>
        </label>
        <input
          id="no-title"
          type="text"
          className={`${INPUT} ${error ? 'border-red-400' : ''}`}
          placeholder="例: 田中家 生命保険 見直し"
          value={draft.title}
          onChange={e => onChange({ title: e.target.value, titleTouched: e.target.value !== '' })}
        />
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </div>

      <div>
        <label htmlFor="no-owner" className={LABEL}>
          担当者 <span className="text-red-500">*</span>
        </label>
        <select id="no-owner" className={INPUT} value={draft.ownerId} onChange={e => onChange({ ownerId: e.target.value })}>
          {users.map(u => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      </div>

      <div>
        <span className={LABEL}>初期ステージ</span>
        <div className="grid grid-cols-2 gap-2">
          {INITIAL_STAGES.map(s => {
            const meta = STAGE_META[s];
            return (
              <button
                key={s}
                type="button"
                onClick={() => { if (draft.stage !== s) onChange({ stage: s }); }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm border transition-colors ${
                  draft.stage === s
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

      {/* ゲートA D-1: 商談日（伝票の日付）。初期ステージの到達日・履歴・初回活動の日付になる */}
      <div className="flex flex-col gap-0.5 max-w-xs">
        <label htmlFor="no-consult-date" className={LABEL}>
          商談日（{draft.stage === 'first_consult' ? '初回相談日' : `${TAB_META.find(t => t.key === draft.stage)?.label ?? ''}日`}）
        </label>
        <DateInput
          id="no-consult-date"
          data-testid="no-consult-date"
          className={INPUT}
          value={draft.consultDate}
          onChange={e => onChange({ consultDate: e.target.value })}
        />
        <span className="text-[11px] text-gray-400">伝票の商談日（過去日可・既定は今日）</span>
      </div>

      {/* D3: 前段の日付（縦並び）。選んだ初期ステージの到達日は上の商談日 */}
      {STAGE_ORDER_7.indexOf(draft.stage as (typeof STAGE_ORDER_7)[number]) > 0 && (
        <div data-testid="no-prev-stage-dates" className="flex flex-col gap-2 max-w-xs">
          <span className={LABEL}>前段の日付（任意）</span>
          <span data-testid="no-same-day-hint" className="text-[11px] text-gray-500">{SAME_DAY_STAGES_HINT}</span>
          {STAGE_ORDER_7.slice(0, STAGE_ORDER_7.indexOf(draft.stage as (typeof STAGE_ORDER_7)[number])).map(st => {
            const key = STAGE_MILESTONE_KEY[st];
            const label = `${TAB_META.find(t => t.key === st)!.label}日`;
            return (
              <div key={st} className="flex flex-col gap-0.5">
                <label className="text-[11px] text-gray-500">{label}</label>
                <DateInput
                  aria-label={label}
                  className={INPUT}
                  value={priorStageDate(draft, key)}
                  onChange={e => {
                    const next = { ...draft.milestones };
                    // W7: 前段は商談日が既定のため、手でクリアしたことを '' で覚える（追従しない）
                    next[key] = e.target.value;
                    onChange({ milestones: next });
                  }}
                />
              </div>
            );
          })}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-medium text-gray-700">対象者 (提案対象世帯員・複数可)</span>
          {persons.length > 0 && (
            <button
              type="button"
              data-testid="no-target-all"
              onClick={() => onChange({ targetPersonIds: allSelected ? [] : persons.map(p => p.id) })}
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
                aria-pressed={draft.targetPersonIds.includes(p.id)}
                onClick={() => onChange({ targetPersonIds: toggleTargetPerson(draft.targetPersonIds, p.id, persons, household?.name) })}
                className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${chipCls(draft.targetPersonIds.includes(p.id), 'blue')}`}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <span className={LABEL}>検討カテゴリ (複数可)</span>
        <div className="flex flex-wrap gap-2">
          {(Object.entries(PRODUCT_CATEGORY_LABELS) as [ProductCategory, string][]).map(([cat, label]) => (
            <button
              key={cat}
              type="button"
              aria-pressed={draft.categories.includes(cat)}
              onClick={() => onChange({ categories: toggleIn(draft.categories, cat) })}
              className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${chipCls(draft.categories.includes(cat), 'indigo')}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="no-confidence" className={LABEL}>確度 <span className="text-red-500">*</span></label>
        <select
          id="no-confidence"
          className={INPUT}
          value={draft.confidence}
          onChange={e => onChange({ confidence: e.target.value as ConfidenceUnified | '' })}
        >
          <option value="">（選択してください）</option>
          {CONFIDENCE_OPTIONS.map(c => (
            <option key={c} value={c}>{CONFIDENCE_LABELS[c]}</option>
          ))}
        </select>
      </div>

      <div id="no-channel">
        <label className={LABEL}>チャネル <span className="text-red-500">*</span></label>
        <ChannelSelect
          channelId={draft.channelId || undefined}
          otherText={draft.channelOtherText}
          onChange={(id, otherText) => onChange({ channelId: id, channelOtherText: otherText || undefined, channelTouched: true })}
        />
      </div>

      <div>
        <label htmlFor="no-memo" className={LABEL}>メモ (任意)</label>
        <textarea
          id="no-memo"
          className={`${INPUT} resize-none`}
          rows={3}
          placeholder="案件メモ"
          value={draft.memo}
          onChange={e => onChange({ memo: e.target.value })}
        />
      </div>
    </div>
  );
}
