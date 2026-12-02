// ProposalProductFormFields.tsx — 提案商品の入力欄 7 項目と検証
// 案件詳細のモーダル（ProposalProductEditModal）と新規案件作成③ペインのインラインフォームで共用する。
// 11/08 指示書 S1 でモーダル本体から中身を変えずに切り出した。

import type { PaymentMode, ProductCategory, Person } from '../../types';
import { useAppStore } from '../../store';
import { insurerKindForCategory } from '../../utils/insurerMatch';
import { InsurerSelect } from '../common/InsurerSelect';
import { ChannelSelect } from '../../pages/HouseholdBatchEntryPage/ChannelSelect';
import { ProposalPremiumFields } from './ProposalPremiumFields';
import { collectContractorIds } from '../../utils/householdContractors';
import {
  PAYMENT_MODE_LABELS,
  PRODUCT_CATEGORY_LABELS,
  paymentModeOf,
  type ProposalProductDraft,
  type ProposalProductErrors,
} from './proposalProductMeta';


interface Props {
  value: ProposalProductDraft;
  /** 1 項目の変更。呼び出し側で該当エラーも消す */
  onChange: (key: keyof ProposalProductDraft, value: unknown) => void;
  errors: ProposalProductErrors;
  householdId: string;
  /** 旧: 保険会社候補 datalist の id。B3 でプルダウン化したため未使用（呼び出し側互換のため残置） */
  datalistId?: string;
}

export function ProposalProductFormFields({ value, onChange, errors, householdId }: Props) {
  const { getPersonsByHousehold, customers, opportunities } = useAppStore();
  const persons: Person[] = getPersonsByHousehold(householdId);
  // W6g (r11j 016-d): 選択肢にも世帯主を示す（世帯員パネルの「世帯主」バッジと揃える）
  const headPersonId = customers.find(c => c.id === householdId)?.headPersonId;
  const headTag = (p: Person) => (p.id === headPersonId ? '（世帯主）' : '');
  // W6i (r11m): 「（契約者）」は世帯員パネルの「契約者」バッジと同じ条件（フラグ or 商品・契約で契約者に指定済み）
  const derivedContractorIds = collectContractorIds(opportunities, householdId);
  const isContractorPerson = (p: Person): boolean => p.isContractor === true || derivedContractorIds.has(p.id);
  const form = value;
  const set = onChange;

  return (
    <>
    {/* Category */}
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">商品カテゴリ</label>
      <select
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        value={form.productCategory}
        onChange={e => set('productCategory', e.target.value as ProductCategory)}
      >
        {(Object.entries(PRODUCT_CATEGORY_LABELS) as [ProductCategory, string][]).map(([k, v]) => (
          <option key={k} value={k}>{v}</option>
        ))}
      </select>
    </div>

    {/* Product name */}
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        商品名 <span className="text-red-500">*</span>
      </label>
      <input
        type="text"
        data-pp-field="productName"
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.productName ? 'border-red-400' : 'border-gray-300'}`}
        placeholder="例: 収入保障保険"
        value={form.productName}
        onChange={e => set('productName', e.target.value)}
      />
      {errors.productName && <p className="text-xs text-red-500 mt-1">{errors.productName}</p>}
    </div>

    {/* Insurer */}
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        保険会社 <span className="text-red-500">*</span>
      </label>
      <InsurerSelect
        id="pp-insurer"
        data-pp-field="insurer"
        kindFilter={insurerKindForCategory(form.productCategory)}
        insurer={form.insurer}
        insurerId={form.insurerId}
        invalid={!!errors.insurer}
        onChange={({ insurer, insurerId }) => {
          set('insurer', insurer);
          set('insurerId', insurerId);
        }}
      />
      {errors.insurer && <p className="text-xs text-red-500 mt-1">{errors.insurer}</p>}
    </div>

    {/* Insured person */}
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">被保険者</label>
      <select
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        value={form.insuredPersonId}
        onChange={e => set('insuredPersonId', e.target.value)}
      >
        <option value="">（未選択）</option>
        {persons.map(p => (
          <option key={p.id} value={p.id}>{p.name}{headTag(p)}</option>
        ))}
      </select>
    </div>

    {/* Contractor（被保険者と別・必須: D4） */}
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        契約者 <span className="text-red-500">*</span>
      </label>
      <select
        aria-label="契約者"
        data-pp-field="contractorPersonId"
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.contractorPersonId ? 'border-red-400' : 'border-gray-300'}`}
        value={form.contractorPersonId ?? ''}
        onChange={e => set('contractorPersonId', e.target.value || undefined)}
      >
        <option value="">（選択してください）</option>
        {/* G6: 契約者フラグの人を先頭に */}
        {[...persons].sort((x, y) => Number(isContractorPerson(y)) - Number(isContractorPerson(x))).map(p => (
          <option key={p.id} value={p.id}>{p.name}{headTag(p)}{isContractorPerson(p) ? '（契約者）' : ''}</option>
        ))}
      </select>
      {errors.contractorPersonId && <p className="text-xs text-red-500 mt-1">{errors.contractorPersonId}</p>}
    </div>

    {/* Payment mode（E2） */}
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">払込方法</label>
      <select
        aria-label="払込方法"
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        value={paymentModeOf(form)}
        onChange={e => set('paymentMode', e.target.value as PaymentMode)}
      >
        {(Object.entries(PAYMENT_MODE_LABELS) as [PaymentMode, string][]).map(([k, v]) => (
          <option key={k} value={k}>{v}</option>
        ))}
      </select>
    </div>

    {/* Premium（払込方法で入力欄が変わる。G4: 下書きチェック付き） */}
    <ProposalPremiumFields form={form} errors={errors} set={set} />

    {/* Face amount */}
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">保険金額 (円・任意)</label>
      <input
        type="number"
        min="0"
        step="1000000"
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder="例: 5000000"
        value={form.faceAmount ?? ''}
        onChange={e => set('faceAmount', e.target.value ? Number(e.target.value) : undefined)}
      />
    </div>

    {/* First-year commission */}
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">初年度手数料 (円・任意)</label>
      <input
        type="number"
        min="0"
        step="1"
        aria-label="初年度手数料"
        data-pp-field="firstYearCommission"
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.firstYearCommission ? 'border-red-400' : 'border-gray-300'}`}
        placeholder="例: 57600"
        value={form.firstYearCommission ?? ''}
        onChange={e => set('firstYearCommission', e.target.value === '' ? undefined : Number(e.target.value))}
      />
      {form.firstYearCommission !== undefined && !errors.firstYearCommission && (
        <p className="text-xs text-gray-500 mt-1">{form.firstYearCommission.toLocaleString('ja-JP')} 円</p>
      )}
      {errors.firstYearCommission && <p className="text-xs text-red-500 mt-1">{errors.firstYearCommission}</p>}
    </div>

    {/* Channel（紹介元） */}
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">チャネル（紹介元・任意）</label>
      <ChannelSelect
        channelId={form.channelId}
        otherText={form.channelOtherText}
        onChange={(id, otherText) => { set('channelId', id || undefined); set('channelOtherText', otherText || undefined); }}
      />
    </div>

    {/* Memo */}
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">メモ (任意)</label>
      <textarea
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        rows={2}
        placeholder="特約・条件など"
        value={form.memo}
        onChange={e => set('memo', e.target.value)}
      />
    </div>
    </>
  );
}
