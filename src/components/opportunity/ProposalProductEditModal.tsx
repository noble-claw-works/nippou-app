import { useEffect, useState } from 'react';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { X } from 'lucide-react';
import type { ProposalProduct } from '../../types';
import {
  newProposalProductId,
  validateProposalProduct,
  normalizeDraftFlag,
  focusFirstProductError,
  isProductDraftDirty,
  type ProposalProductErrors,
} from './proposalProductMeta';
import { ProposalProductFormFields } from './ProposalProductFormFields';
import { useAppStore } from '../../store';

// =====================================================
// ProposalProductEditModal — 提案商品編集モーダル
// =====================================================

interface Props {
  product?: ProposalProduct;  // undefined = new
  opportunityId: string;
  householdId: string;
  onClose: () => void;
  onSave: (product: ProposalProduct) => void;
}

export function ProposalProductEditModal({ product, householdId, onClose, onSave }: Props) {
  const { getPersonsByHousehold } = useAppStore();
  // G6: 新規商品の契約者は isContractor の先頭を既定に
  const defaultContractor = product ? undefined : getPersonsByHousehold(householdId)
    .find(p => (p as { isContractor?: boolean }).isContractor === true)?.id;
  const [form, setForm] = useState<Omit<ProposalProduct, 'id'>>({
    productCategory: product?.productCategory ?? 'life',
    productName: product?.productName ?? '',
    insurer: product?.insurer ?? '',
    insurerId: product?.insurerId,
    insuredPersonId: product?.insuredPersonId ?? '',
    contractorPersonId: product?.contractorPersonId ?? (product?.contractorExternal ? undefined : defaultContractor),
    contractorExternal: product?.contractorExternal,
    insuredExternal: product?.insuredExternal,
    isDraft: product?.isDraft,
    channelId: product?.channelId,
    channelOtherText: product?.channelOtherText,
    firstYearCommission: product?.firstYearCommission,
    paymentMode: product?.paymentMode,
    annualPremium: product?.annualPremium,
    lumpSumPremium: product?.lumpSumPremium,
    monthlyPremium: product?.monthlyPremium ?? 0,
    faceAmount: product?.faceAmount,
    memo: product?.memo ?? '',
    milestones: product?.milestones,
  });
  const [errors, setErrors] = useState<ProposalProductErrors>({});
  // r3 ⑤: ×・キャンセル・Esc・背景クリックのどれで閉じても、未保存なら確認を出す
  const [baseline] = useState(form);
  const [discardOpen, setDiscardOpen] = useState(false);
  const requestClose = () => {
    if (isProductDraftDirty(baseline, form)) setDiscardOpen(true);
    else onClose();
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || discardOpen) return;
      if (isProductDraftDirty(baseline, form)) setDiscardOpen(true);
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [baseline, form, discardOpen, onClose]);

  const set = (key: keyof typeof form, value: unknown) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => { const e = { ...prev }; delete e[key as keyof ProposalProductErrors]; return e; });
  };

  const validate = () => {
    const e = validateProposalProduct(form, { requireMasterInsurer: true });
    setErrors(e);
    // D7: 最初のエラー欄へ移動（描画後にフォーカス）
    if (Object.keys(e).length > 0) setTimeout(() => focusFirstProductError(e), 0);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    onSave(normalizeDraftFlag({
      ...product, // stage / milestones / reflection 等、フォームに無い項目を保持
      ...form,
      // E2: 払込方法に無関係な金額欄は持ち越さない（月払合計は月払のみ）
      monthlyPremium: (form.paymentMode ?? 'monthly') === 'monthly' ? form.monthlyPremium : 0,
      annualPremium: form.paymentMode === 'annual' ? form.annualPremium : undefined,
      lumpSumPremium: form.paymentMode === 'lump' ? form.lumpSumPremium : undefined,
      id: product?.id ?? newProposalProductId(),
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b sticky top-0 bg-white z-10">
          <h2 className="font-semibold text-gray-800">
            {product ? '提案商品を編集' : '提案商品を追加'}
          </h2>
          <button type="button" onClick={requestClose} aria-label="閉じる" className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <ProposalProductFormFields
            value={form}
            onChange={set}
            errors={errors}
            householdId={householdId}
            datalistId="insurers-list"
            lockedEstablishedDate={product?.milestones?.establishedDate}
          />
        </div>

        {/* Footer */}
        <div className="flex gap-2 justify-end px-5 pb-5 sticky bottom-0 bg-white border-t pt-3">
          <button type="button" onClick={requestClose} className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
            キャンセル
          </button>
          <button type="button" onClick={handleSave} className="px-4 py-2 text-sm text-white bg-blue-500 hover:bg-blue-600 rounded-lg">
            保存
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={discardOpen}
        title="入力を破棄しますか？"
        message="入力中の提案商品は保存されません"
        confirmLabel="破棄して閉じる"
        confirmVariant="danger"
        onConfirm={() => {
          setDiscardOpen(false);
          onClose();
        }}
        onClose={() => setDiscardOpen(false)}
      />
    </div>
  );
}
