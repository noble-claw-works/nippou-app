// QuickHouseholdInlineForm.tsx — ①ペイン内で新規世帯を 3 項目で登録する（11/08 指示書 A3・D1）
// 世帯名・区分・主担当だけ。登録と同時に世帯名の世帯主 1 名を作る（createHouseholdWithHead）。

import { useState } from "react";
import { useAppStore } from "../../store";
import type { CustomerType } from "../../types/core";
import {
  createHouseholdWithHead,
  HEAD_NAME_REQUIRED_MESSAGE,
  headNameLabel,
} from "../../utils/createHouseholdWithHead";
import { useSameNameGuard } from "../../components/household/useSameNameGuard";
import { parseAnnualIncome } from "../../utils/annualIncome";
import { suggestHouseholdName } from "../../utils/householdPlaceholder";
import { SameNameHouseholdNotice } from "./SameNameHouseholdNotice";

interface Props {
  initialName: string;
  onCreated: (householdId: string) => void;
  onCancel: () => void;
  /** 項目9: 同名の既存世帯へ切り替える（未指定なら onCreated を使う） */
  onUseExisting?: (householdId: string) => void;
}

const TYPE_OPTIONS: { value: CustomerType; label: string }[] = [
  { value: 'individual', label: '個人' },
  { value: 'corporate', label: '法人' },
];

export function QuickHouseholdInlineForm({ initialName, onCreated, onCancel, onUseExisting }: Props) {
  const { users, currentUserId, addCustomer, addPerson, updateCustomer, addToast } = useAppStore();
  const activeUsers = users.filter(u => u.status === 'active');
  // G5: 世帯主氏名（必須）と世帯名（任意・「姓+家」自動補完）を分離
  const [headName, setHeadName] = useState(initialName);
  // S4 D-1: 開いた直後(未入力)は赤字を出さず、欄に触れて空のときだけ出す
  const [headTouched, setHeadTouched] = useState(false);
  const [name, setName] = useState('');
  const autoName = suggestHouseholdName(headName);
  const [type, setType] = useState<CustomerType>('individual');
  const [primaryUserId, setPrimaryUserId] = useState(currentUserId);
  const [submitting, setSubmitting] = useState(false);
  const [income, setIncome] = useState("");
  const [incomeError, setIncomeError] = useState("");
  // W6b 裁定⑤: 同名世帯があれば保存前に確認
  const { guard, dialog } = useSameNameGuard(onUseExisting ?? onCreated);

  const handleSubmit = () => {
    if (!headName.trim() || submitting) return;
    const parsed = parseAnnualIncome(income);
    if (parsed.error) {
      setIncomeError(parsed.error);
      return;
    }
    setIncomeError("");
    guard({ name: name.trim() || autoName, headName }, () => {
      setSubmitting(true);
      const id = createHouseholdWithHead(
        { addCustomer, addPerson, updateCustomer },
        { name: name.trim() || autoName, headName, type, primaryUserId, annualIncome: parsed.value },
      );
      setSubmitting(false);
      if (!id) {
        addToast({ type: 'error', message: '世帯の登録に失敗しました' });
        return;
      }
      addToast({ type: 'success', message: `${name.trim() || autoName} を登録しました（世帯主: ${headName.trim()}）` });
      onCreated(id);
    });
  };

  return (
    <div className="px-3 py-3 border-b border-blue-100 bg-blue-50 space-y-2">
      <p className="text-xs font-semibold text-blue-700">新規世帯を登録</p>
      <div>
        <label htmlFor="qh-head-name" className="block text-[10px] text-gray-500 mb-0.5">
          {headNameLabel(type)} <span className="text-red-500">*</span>
        </label>
        <input
          id="qh-head-name"
          type="text"
          value={headName}
          onChange={e => {
            setHeadName(e.target.value);
            setHeadTouched(true);
          }}
          onBlur={() => setHeadTouched(true)}
          placeholder="例: 山田 太郎"
          className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400"
          autoFocus
        />
        {!headName.trim() && headTouched && (
          <p data-testid="head-name-required" className="text-xs text-red-600 mt-0.5">
            {HEAD_NAME_REQUIRED_MESSAGE}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="qh-name" className="block text-[10px] text-gray-500 mb-0.5">
          世帯名 <span className="text-gray-400">(任意・空なら自動)</span>
        </label>
        <input
          id="qh-name"
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder={autoName || "例: 山田家"}
          className="w-full text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400"
        />
      </div>
      <SameNameHouseholdNotice
        name={name.trim() || autoName}
        headName={headName}
        onUseExisting={onUseExisting ?? onCreated}
      />
      <fieldset>
        <legend className="block text-[10px] text-gray-500 mb-0.5">区分</legend>
        <div className="flex gap-3">
          {TYPE_OPTIONS.map(opt => (
            <label key={opt.value} className="flex items-center gap-1 text-sm text-gray-700">
              <input
                type="radio"
                name="qh-type"
                value={opt.value}
                checked={type === opt.value}
                onChange={() => setType(opt.value)}
              />
              {opt.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="qh-owner" className="block text-[10px] text-gray-500 mb-0.5">主担当</label>
        <select
          id="qh-owner"
          value={primaryUserId}
          onChange={e => setPrimaryUserId(e.target.value)}
          className="w-full text-sm border border-gray-300 rounded px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
        >
          {activeUsers.map(u => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label
          htmlFor="qh-income"
          className="block text-[10px] text-gray-500 mb-0.5"
        >
          世帯主年収（万円）<span className="text-gray-400">(任意)</span>
        </label>
        <input
          id="qh-income"
          type="number"
          min={0}
          value={income}
          onChange={(e) => setIncome(e.target.value)}
          placeholder="例: 500"
          className="w-32 text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400"
        />
        {incomeError && (
          <p role="alert" className="text-xs text-red-600 mt-0.5">
            {incomeError}
          </p>
        )}
      </div>
      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1 text-xs text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
        >
          キャンセル
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!headName.trim() || submitting}
          className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          登録して案件へ進む
        </button>
      </div>
      {dialog}
    </div>
  );
}
