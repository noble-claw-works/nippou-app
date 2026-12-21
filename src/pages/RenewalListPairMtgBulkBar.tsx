// =====================================================
// RenewalListPairMtgBulkBar — ペアMTGモードの一括変更バー
//
// 選択行へ 予定手続き手段 / 超保険化提案 / 留意事項 をまとめて適用する。
// 入力した項目だけ patch に含め、空（変更しない）の項目は既存値を変えない。
// 保存は各行 save(id, patch)（= saveRenewalSurvey の pairMtg 部分パッチ・store 側 merge）。
// =====================================================
import { useEffect, useState } from "react";
import {
  RENEWAL_METHOD_OPTIONS,
  RENEWAL_SUPER_INS_LOSS_OPTIONS,
} from "../utils/renewalLabels";
import type { RenewalMethod } from "../types";
import type {
  RenewalPairMtgSurvey,
  SuperInsuranceLossStatus,
} from "../types/renewal";

const CTL_CLS =
  "px-2 py-1 text-xs border border-gray-200 rounded bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-300";
const DONE_MS = 4000;

export interface RenewalListPairMtgBulkBarProps {
  selectedIds: string[];
  save: (id: string, patch: Partial<RenewalPairMtgSurvey>) => void;
  onClearSelection: () => void;
  onError: (message: string) => void;
}

export function RenewalListPairMtgBulkBar({
  selectedIds,
  save,
  onClearSelection,
  onError,
}: RenewalListPairMtgBulkBarProps) {
  const [method, setMethod] = useState("");
  const [loss, setLoss] = useState("");
  const [notes, setNotes] = useState("");
  const [done, setDone] = useState<number | null>(null);

  useEffect(() => {
    if (done === null) return;
    const t = setTimeout(() => setDone(null), DONE_MS);
    return () => clearTimeout(t);
  }, [done]);

  const count = selectedIds.length;

  // 選択し直したら（1件以上）前回の適用完了メッセージは消す。選択を全部外した場合も残さない
  const [prevCount, setPrevCount] = useState(count);
  if (prevCount !== count) {
    setPrevCount(count);
    if (count > 0 && done !== null) setDone(null);
  }
  const hasInput = method !== "" || loss !== "" || notes !== "";

  const apply = () => {
    const patch: Partial<RenewalPairMtgSurvey> = {};
    if (method) patch.plannedMethod = method as RenewalMethod;
    if (loss) patch.superInsuranceLoss = loss as SuperInsuranceLossStatus;
    if (notes) patch.notes = notes;
    if (Object.keys(patch).length === 0) return;
    try {
      selectedIds.forEach((id) => save(id, patch));
    } catch {
      onError("保存に失敗しました。もう一度お試しください。");
      return;
    }
    setMethod("");
    setLoss("");
    setNotes("");
    onClearSelection();
    setDone(count);
  };

  if (count === 0 && done === null) return null;

  return (
    <div
      data-testid="pairmtg-bulk-bar"
      className="flex flex-wrap items-center gap-2 mb-3 px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg text-xs"
    >
      {count > 0 && (
        <>
          <span className="font-medium text-blue-800">{count}件選択中</span>
          <select
            aria-label="一括: 予定手続き手段"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className={CTL_CLS}
          >
            <option value="">予定手続き手段: 変更しない</option>
            {RENEWAL_METHOD_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <select
            aria-label="一括: 超保険化提案"
            value={loss}
            onChange={(e) => setLoss(e.target.value)}
            className={CTL_CLS}
          >
            <option value="">超保険化提案: 変更しない</option>
            {RENEWAL_SUPER_INS_LOSS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <input
            type="text"
            aria-label="一括: 留意事項"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="留意事項: 変更しない"
            className={`${CTL_CLS} w-56`}
          />
          <button
            type="button"
            onClick={apply}
            disabled={!hasInput}
            className="px-3 py-1 font-medium bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            選択した行に適用
          </button>
          <button
            type="button"
            onClick={onClearSelection}
            className="px-2 py-1 text-gray-600 hover:text-gray-900"
          >
            選択解除
          </button>
        </>
      )}
      {done !== null && (
        <span role="status" className="ml-auto font-medium text-green-700">
          {done}件に適用しました
        </span>
      )}
    </div>
  );
}
