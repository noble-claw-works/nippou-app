// UnsavedProductDialog.tsx — ゲートA D-2: 提案商品フォームが未保存のまま「作成する」を押したときの確認
// 「保存して作成」「破棄して作成」「戻る」の 3 択。
import { Modal } from '../../components/ui/Modal';

interface Props {
  open: boolean;
  onSaveAndCreate: () => void;
  onDiscardAndCreate: () => void;
  onBack: () => void;
}

export function UnsavedProductDialog({ open, onSaveAndCreate, onDiscardAndCreate, onBack }: Props) {
  return (
    <Modal
      open={open}
      onClose={onBack}
      title="提案商品が保存されていません"
      size="xs"
      closeOnBackdrop={false}
      footer={
        <>
          <button type="button" onClick={onBack}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
            戻る
          </button>
          <button type="button" onClick={onDiscardAndCreate}
            className="px-4 py-2 text-sm font-medium text-red-600 bg-white border border-red-300 rounded-lg hover:bg-red-50">
            破棄して作成
          </button>
          <button type="button" onClick={onSaveAndCreate}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
            保存して作成
          </button>
        </>
      }
    >
      <p className="text-sm text-gray-700">
        入力中の提案商品があります。保存してから案件を作成しますか？
      </p>
    </Modal>
  );
}
