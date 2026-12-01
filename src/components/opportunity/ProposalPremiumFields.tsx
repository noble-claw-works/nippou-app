// ProposalPremiumFields.tsx — 提案商品フォームの保険料欄（G4: 「保険料未確定（下書き保存）」チェック付き）
// ProposalProductFormFields から 400 行対策で切り出し。
import type { ProposalProductDraft, ProposalProductErrors } from './proposalProductMeta';
import { paymentModeOf } from './proposalProductMeta';

interface Props {
  form: ProposalProductDraft;
  errors: ProposalProductErrors;
  set: (key: keyof ProposalProductDraft, value: unknown) => void;
}

export function ProposalPremiumFields({ form, errors, set }: Props) {
  const draft = form.isDraft === true;
  return (
    <>
    <label className="flex items-center gap-2 text-sm text-gray-700">
      <input
        type="checkbox"
        aria-label="保険料未確定（下書き保存）"
        checked={draft}
        onChange={e => set('isDraft', e.target.checked)}
      />
      保険料未確定（下書き保存）
    </label>
    <div className={draft ? 'opacity-50' : ''} data-testid="premium-fields">
    {/* Premium（払込方法で入力欄が変わる） */}
    {paymentModeOf(form) === 'monthly' && (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        月払額 (円) {!draft && <span className="text-red-500">*</span>}
      </label>
      <input
        disabled={draft}
        type="number"
        min="0"
        step="100"
        data-pp-field="monthlyPremium"
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.monthlyPremium ? 'border-red-400' : 'border-gray-300'}`}
        placeholder="例: 4800"
        value={form.monthlyPremium || ''}
        onChange={e => set('monthlyPremium', Number(e.target.value))}
      />
      {errors.monthlyPremium && <p className="text-xs text-red-500 mt-1">{errors.monthlyPremium}</p>}
    </div>
    )}
    {paymentModeOf(form) === 'annual' && (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        年払額 (円) {!draft && <span className="text-red-500">*</span>}
      </label>
      <input
        disabled={draft}
        type="number"
        min="0"
        step="1000"
        aria-label="年払額"
        data-pp-field="annualPremium"
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.annualPremium ? 'border-red-400' : 'border-gray-300'}`}
        placeholder="例: 57600"
        value={form.annualPremium || ''}
        onChange={e => set('annualPremium', e.target.value ? Number(e.target.value) : undefined)}
      />
      {errors.annualPremium && <p className="text-xs text-red-500 mt-1">{errors.annualPremium}</p>}
    </div>
    )}
    {paymentModeOf(form) === 'lump' && (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        一時払額 (円) {!draft && <span className="text-red-500">*</span>}
      </label>
      <input
        disabled={draft}
        type="number"
        min="0"
        step="10000"
        aria-label="一時払額"
        data-pp-field="lumpSumPremium"
        className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.lumpSumPremium ? 'border-red-400' : 'border-gray-300'}`}
        placeholder="例: 1000000"
        value={form.lumpSumPremium || ''}
        onChange={e => set('lumpSumPremium', e.target.value ? Number(e.target.value) : undefined)}
      />
      {errors.lumpSumPremium && <p className="text-xs text-red-500 mt-1">{errors.lumpSumPremium}</p>}
    </div>
    )}


    </div>
    </>
  );
}
