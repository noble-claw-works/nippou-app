// =====================================================
// RenewalListPairMtgCells — ペアMTGモードの行セル3列（予定手続き手段/超保険化提案/留意事項）
//
// プルダウンは選択時点で即保存、留意事項は blur / Enter で値変更時のみ保存。
// 保存は survey.pairMtg への部分パッチ（store 側で merge され他キーは保持）。
// =====================================================
import { useState } from "react";
import {
  RENEWAL_METHOD_OPTIONS,
  RENEWAL_SUPER_INS_LOSS_OPTIONS,
} from "../utils/renewalLabels";
import type { RenewalCase, RenewalMethod } from "../types";
import type {
  RenewalPairMtgSurvey,
  SuperInsuranceLossStatus,
} from "../types/renewal";

const INPUT_CLS =
  "w-full px-2 py-1 text-sm border border-gray-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-300";

export interface RenewalListPairMtgCellsProps {
  rc: RenewalCase;
  savePairMtg: (id: string, patch: Partial<RenewalPairMtgSurvey>) => void;
  onError: (message: string) => void;
}

export function RenewalListPairMtgCells({
  rc,
  savePairMtg,
  onError,
}: RenewalListPairMtgCellsProps) {
  const pm = rc.survey.pairMtg;
  const storedNotes = pm?.notes ?? "";
  const [notes, setNotes] = useState(storedNotes);

  // store 最新への追従（render 中の state 調整）
  const [prevStored, setPrevStored] = useState(storedNotes);
  if (prevStored !== storedNotes) {
    setPrevStored(storedNotes);
    setNotes(storedNotes);
  }

  const save = (patch: Partial<RenewalPairMtgSurvey>) => {
    try {
      savePairMtg(rc.id, patch);
    } catch {
      onError("保存に失敗しました。もう一度お試しください。");
    }
  };

  const commitNotes = () => {
    if (notes === storedNotes) return;
    save({ notes });
  };

  return (
    <>
      <td className="px-3 py-3 whitespace-nowrap min-w-[10rem]">
        <select
          aria-label="予定手続き手段"
          value={pm?.plannedMethod ?? ""}
          onChange={(e) =>
            save({
              plannedMethod: (e.target.value || undefined) as
                | RenewalMethod
                | undefined,
            })
          }
          className={INPUT_CLS}
        >
          <option value="">—</option>
          {RENEWAL_METHOD_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-3 whitespace-nowrap min-w-[10rem]">
        <select
          aria-label="超保険化提案"
          value={pm?.superInsuranceLoss ?? ""}
          onChange={(e) =>
            save({
              superInsuranceLoss: (e.target.value || undefined) as
                | SuperInsuranceLossStatus
                | undefined,
            })
          }
          className={INPUT_CLS}
        >
          <option value="">—</option>
          {RENEWAL_SUPER_INS_LOSS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </td>
      <td className="px-3 py-3 min-w-[10rem] max-w-[16rem]">
        <input
          type="text"
          aria-label="留意事項"
          value={notes}
          title={notes || undefined}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={commitNotes}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitNotes();
          }}
          placeholder="—"
          className={`${INPUT_CLS} truncate`}
        />
      </td>
    </>
  );
}
