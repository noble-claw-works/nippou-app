// HouseholdForm.tsx — 顧客一覧（HouseholdListFull / HouseholdListPane）の世帯追加・編集フォーム
// W6b: 2 か所に重複していたインライン実装を共通化。
//  新規（initial なし）: 世帯主（法人は代表者/世帯主）必須・同名注意・保存前の同名確認（裁定④⑤）
//  編集（initial あり）: 従来どおり（世帯主欄・同名確認は出さない）
import { useState } from 'react';
import type { Customer, CustomerType } from '../../types';
import { useAppStore } from '../../store';
import { FormField } from '../ui/EmptyState';
import { SameNameHouseholdNotice } from '../../pages/NewOpportunityPage/SameNameHouseholdNotice';
import { HEAD_NAME_REQUIRED_MESSAGE, headNameLabel } from '../../utils/createHouseholdWithHead';
import { useSameNameGuard } from './useSameNameGuard';

const TYPE_LABELS: Record<string, string> = {
  individual: '個人',
  corporate: '法人',
  prospect: '見込み',
};

interface Props {
  initial?: Partial<Customer>;
  /** headName は新規時のみ意味を持つ（編集時は ''） */
  onSave: (data: Partial<Customer>, headName: string) => void;
  onCancel: () => void;
  /** 新規時: 同名確認・同名注意で「この世帯を開く／使う」を押したとき */
  onOpenExisting?: (householdId: string) => void;
}

const inputCls =
  'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export function HouseholdForm({ initial, onSave, onCancel, onOpenExisting }: Props) {
  const isNew = !initial;
  const [form, setForm] = useState<Partial<Customer>>({
    name: '',
    type: 'individual',
    area: '',
    tags: [],
    memo: '',
    familyMemo: '',
    ...initial,
  });
  const [headName, setHeadName] = useState('');
  const [headTouched, setHeadTouched] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const { users } = useAppStore();
  const openExisting = onOpenExisting ?? (() => onCancel());
  const { guard, dialog } = useSameNameGuard(openExisting);

  const headMissing = isNew && !headName.trim();
  const canSave = !!form.name?.trim() && !headMissing;
  // 開いた直後(未入力)は赤字を出さず、欄に触れて空のままのときだけ出す
  const showHeadError = headMissing && headTouched;

  const addTag = () => {
    if (tagInput.trim() && !(form.tags ?? []).includes(tagInput.trim())) {
      setForm(f => ({ ...f, tags: [...(f.tags ?? []), tagInput.trim()] }));
      setTagInput('');
    }
  };

  const handleSave = () => {
    if (!canSave) return;
    if (!isNew) {
      onSave(form, '');
      return;
    }
    guard({ name: form.name ?? '', headName }, () => onSave(form, headName.trim()));
  };

  return (
    <div className="space-y-4">
      <FormField label="世帯名" required>
        <input
          aria-label="世帯名"
          value={form.name ?? ''}
          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          className={inputCls}
        />
      </FormField>
      {isNew && (
        <>
          <SameNameHouseholdNotice name={form.name ?? ''} headName={headName} onUseExisting={openExisting} />
          <FormField label={headNameLabel(form.type)} required>
            <input
              aria-label={headNameLabel(form.type)}
              data-testid="household-head-name"
              value={headName}
              onChange={e => {
                setHeadName(e.target.value);
                setHeadTouched(true);
              }}
              onBlur={() => setHeadTouched(true)}
              placeholder={form.type === 'corporate' ? '例: 代表 山田 太郎' : '例: 田中 太郎'}
              className={`${inputCls} ${showHeadError ? 'border-red-300' : ''}`}
            />
            {showHeadError ? (
              <p data-testid="head-name-required" className="text-xs text-red-600 mt-1">
                {HEAD_NAME_REQUIRED_MESSAGE}
              </p>
            ) : (
              <p className="text-xs text-gray-400 mt-1">世帯主として世帯員1人目に登録されます</p>
            )}
          </FormField>
        </>
      )}
      <FormField label="区分">
        <div className="flex gap-2 flex-wrap">
          {(['individual', 'corporate'] as CustomerType[]).map(t => (
            <button
              key={t}
              type="button"
              onClick={() => setForm(f => ({ ...f, type: t }))}
              className={`px-3 py-1.5 text-xs rounded-lg border ${
                form.type === t ? 'bg-blue-50 border-blue-400 text-blue-700' : 'border-gray-200 text-gray-600'
              }`}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </FormField>
      <FormField label="エリア">
        <input
          value={form.area ?? ''}
          onChange={e => setForm(f => ({ ...f, area: e.target.value }))}
          className={inputCls}
        />
      </FormField>
      <FormField label="主担当">
        <select
          value={form.primaryUserId ?? ''}
          onChange={e => setForm(f => ({ ...f, primaryUserId: e.target.value }))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none"
        >
          <option value="">選択なし</option>
          {users.filter(u => u.status === 'active').map(u => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      </FormField>
      <FormField label="家族構成メモ">
        <textarea
          value={form.familyMemo ?? ''}
          onChange={e => setForm(f => ({ ...f, familyMemo: e.target.value }))}
          rows={2}
          placeholder="例: 配偶者・子2名あり"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none resize-none"
        />
      </FormField>
      <FormField label="タグ">
        <div className="flex gap-2 mb-2 flex-wrap">
          {(form.tags ?? []).map(tag => (
            <span key={tag} className="flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full">
              {tag}
              <button
                type="button"
                onClick={() => setForm(f => ({ ...f, tags: f.tags?.filter(t => t !== tag) }))}
                className="text-blue-400 hover:text-blue-700"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={tagInput}
            onChange={e => setTagInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addTag()}
            placeholder="タグを入力してEnter"
            className="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none"
          />
          <button type="button" onClick={addTag} className="px-3 py-1.5 text-xs bg-gray-100 rounded-lg hover:bg-gray-200">
            追加
          </button>
        </div>
      </FormField>
      <FormField label="メモ">
        <textarea
          value={form.memo ?? ''}
          onChange={e => setForm(f => ({ ...f, memo: e.target.value }))}
          rows={2}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none resize-none"
        />
      </FormField>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          キャンセル
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!canSave}
          className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          保存
        </button>
      </div>
      {dialog}
    </div>
  );
}
