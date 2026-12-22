// ProposalProductFormFields.tsx — 提案商品の入力欄 7 項目と検証
// 案件詳細のモーダル（ProposalProductEditModal）と新規案件作成③ペインのインラインフォームで共用する。
// 11/08 指示書 S1 でモーダル本体から中身を変えずに切り出した。

import type { PaymentMode, ProductCategory, Person } from '../../types';
import { useAppStore } from '../../store';
import { insurerKindForCategory } from '../../utils/insurerMatch';
import { InsurerSelect } from '../common/InsurerSelect';
import { ProposalPremiumFields } from './ProposalPremiumFields';
import { collectContractorIds } from '../../utils/householdContractors';
import { productDateFields } from '../../utils/productDates';
import { canUnlockEstablished } from '../../utils/establishedGuard';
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
  /** 編集前から成立日が入っている場合のその日付。管理者以外は取り消し不可（主上確定 2026-12-22） */
  lockedEstablishedDate?: string;
}

/** W10: 世帯外の人の氏名（必須）＋続柄・関係（任意） */
function ExternalPartyInputs({ kind, value, onChange, nameError }: {
  kind: '契約者' | '被保険者';
  value: { name: string; relation?: string };
  onChange: (v: { name: string; relation?: string } | undefined) => void;
  nameError?: string;
}) {
  const field = kind === '契約者' ? 'contractorExternalName' : 'insuredExternalName';
  return (
    <div className="mt-2 space-y-2 rounded-lg bg-gray-50 border border-gray-200 p-3">
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          {kind}の氏名 <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          aria-label={`${kind}の氏名`}
          data-pp-field={field}
          className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${nameError ? 'border-red-400' : 'border-gray-300'}`}
          placeholder="例: 山田 太郎"
          autoComplete="off"
          value={value.name}
          onChange={e => onChange({ ...value, name: e.target.value })}
        />
        {nameError && <p className="text-xs text-red-500 mt-1">{nameError}</p>}
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">続柄・関係（任意）</label>
        <input
          type="text"
          aria-label={`${kind}の続柄・関係`}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="例: 別居の父、知人"
          autoComplete="off"
          value={value.relation ?? ''}
          onChange={e => onChange({ ...value, relation: e.target.value })}
        />
      </div>
    </div>
  );
}

export function ProposalProductFormFields({ value, onChange, errors, householdId, lockedEstablishedDate }: Props) {
  const { getPersonsByHousehold, customers, opportunities, insuranceProducts, currentRole } = useAppStore();
  // W7: 商品名候補（選択中の保険会社の有効な商品。未選択なら空）
  const productCandidates = value.insurerId
    ? insuranceProducts
        .filter(p => p.isActive && p.insurerId === value.insurerId)
        .sort((x, y) => x.order - y.order)
    : [];
  const persons: Person[] = getPersonsByHousehold(householdId);
  // W6g (r11j 016-d): 選択肢にも世帯主を示す（世帯員パネルの「世帯主」バッジと揃える）
  const headPersonId = customers.find(c => c.id === householdId)?.headPersonId;
  const headTag = (p: Person) => (p.id === headPersonId ? '（世帯主）' : '');
  // W6i (r11m): 「（契約者）」は世帯員パネルの「契約者」バッジと同じ条件（フラグ or 商品・契約で契約者に指定済み）
  const derivedContractorIds = collectContractorIds(opportunities, householdId);
  const isContractorPerson = (p: Person): boolean => p.isContractor === true || derivedContractorIds.has(p.id);
  const form = value;
  const set = onChange;
  // W10: 世帯外の人（Person には登録しない）。選択値は特別値、保存は External に持つ
  const EXTERNAL = '__external__';
  const pickInsured = (v: string) => {
    if (v === EXTERNAL) {
      set('insuredPersonId', '');
      set('insuredExternal', form.insuredExternal ?? { name: '' });
    } else {
      set('insuredPersonId', v);
      set('insuredExternal', undefined);
    }
  };
  const pickContractor = (v: string) => {
    if (v === EXTERNAL) {
      set('contractorPersonId', undefined);
      set('contractorExternal', form.contractorExternal ?? { name: '' });
    } else {
      set('contractorPersonId', v || undefined);
      set('contractorExternal', undefined);
    }
  };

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
        list="pp-product-options"
        autoComplete="off"
        value={form.productName}
        onChange={e => set('productName', e.target.value)}
      />
      {/* W7: 保険会社を選ぶと、その会社の商品名候補が出る（候補以外の自由入力も可） */}
      <datalist id="pp-product-options">
        {productCandidates.map(p => <option key={p.id} value={p.name} />)}
      </datalist>
      {errors.productName && <p className="text-xs text-red-500 mt-1">{errors.productName}</p>}
    </div>

    {/* Insured person */}
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">被保険者</label>
      <select
        aria-label="被保険者"
        data-pp-field="insuredPersonId"
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.insuredPersonId ? 'border-red-400' : 'border-gray-300'}`}
        value={form.insuredExternal ? EXTERNAL : form.insuredPersonId}
        onChange={e => pickInsured(e.target.value)}
      >
        <option value="">（未選択）</option>
        {persons.map(p => (
          <option key={p.id} value={p.id}>{p.name}{headTag(p)}</option>
        ))}
        <option value={EXTERNAL}>世帯外の人</option>
      </select>
      {form.insuredExternal && (
        <ExternalPartyInputs
          kind="被保険者"
          value={form.insuredExternal}
          onChange={v => set('insuredExternal', v)}
          nameError={errors.insuredPersonId}
        />
      )}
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
        value={form.contractorExternal ? EXTERNAL : (form.contractorPersonId ?? '')}
        onChange={e => pickContractor(e.target.value)}
      >
        <option value="">（選択してください）</option>
        {/* G6: 契約者フラグの人を先頭に */}
        {[...persons].sort((x, y) => Number(isContractorPerson(y)) - Number(isContractorPerson(x))).map(p => (
          <option key={p.id} value={p.id}>{p.name}{headTag(p)}{isContractorPerson(p) ? '（契約者）' : ''}</option>
        ))}
        <option value={EXTERNAL}>世帯外の人</option>
      </select>
      {form.contractorExternal ? (
        <ExternalPartyInputs
          kind="契約者"
          value={form.contractorExternal}
          onChange={v => set('contractorExternal', v)}
          nameError={errors.contractorPersonId}
        />
      ) : (
        errors.contractorPersonId && <p className="text-xs text-red-500 mt-1">{errors.contractorPersonId}</p>
      )}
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

    {/* 商品ごとの契約予定日・契約日・成立日（任意・#305） */}
    <fieldset className="border border-gray-200 rounded-lg p-3" data-testid="pp-date-fields">
      <legend className="px-1 text-sm font-medium text-gray-700">日付（任意）</legend>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {productDateFields([form.productCategory]).map(({ key, label }) => (
          <div key={key}>
            <label htmlFor={`pp-${key}`} className="block text-sm text-gray-700 mb-1">{label}</label>
            <input
              id={`pp-${key}`}
              type="date"
              data-testid={`pp-input-${key}`}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={form.milestones?.[key] ?? ''}
              disabled={key === 'establishedDate' && Boolean(lockedEstablishedDate) && !canUnlockEstablished(currentRole)}
              title={key === 'establishedDate' && lockedEstablishedDate && !canUnlockEstablished(currentRole) ? '成立日の取り消しは管理者のみ可能です' : undefined}
              onChange={e => {
                const next = { ...(form.milestones ?? {}) };
                if (e.target.value) next[key] = e.target.value;
                else delete next[key];
                set('milestones', Object.keys(next).length > 0 ? next : undefined);
              }}
            />
          </div>
        ))}
      </div>
    </fieldset>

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
