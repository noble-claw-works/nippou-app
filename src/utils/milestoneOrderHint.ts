/**
 * milestoneOrderHint.ts — 「日付の順序が逆です」警告の詳細化（D-3）
 *
 * どの段の日付を直せばよいかを文章で示し、各段の日付欄へ移動するための key を返す。
 * 片方が今日（ステージ変更時の自動記録）なら、そちらを「要確認」として先に示す。
 */
import type { ContractMilestones } from "../types";
import { getMilestoneOrderWarnings } from "./householdBatchEntry";

export interface MilestoneOrderHint {
  earlier: keyof ContractMilestones;
  later: keyof ContractMilestones;
  earlierLabel: string;
  laterLabel: string;
  /** 直す候補として先に示す段（今日の自動記録の側）。判断できなければ null */
  suspect: keyof ContractMilestones | null;
  /** 「〇〇日を直す」ボタンの並び（要確認の段を先頭） */
  fixOrder: Array<keyof ContractMilestones>;
  message: string;
}

const md = (iso: string) => iso.slice(5).replace("-", "/");

export function getMilestoneOrderHints(
  milestones: ContractMilestones | undefined,
  today: string,
): MilestoneOrderHint[] {
  if (!milestones) return [];
  return getMilestoneOrderWarnings(milestones).map((w) => {
    const ed = milestones[w.earlier] as string;
    const ld = milestones[w.later] as string;
    const suspect =
      ed === today && ld !== today ? w.earlier : ld === today && ed !== today ? w.later : null;
    const head = `${w.earlierLabel}（${md(ed)}）が${w.laterLabel}（${md(ld)}）より後になっています。`;
    const tail = suspect
      ? `${suspect === w.earlier ? w.earlierLabel : w.laterLabel}は今日の自動記録の可能性があります。実際の日付に直してください`
      : `${w.earlierLabel}か${w.laterLabel}のどちらかを直してください`;
    const fixOrder = suspect === w.later ? [w.later, w.earlier] : [w.earlier, w.later];
    return { ...w, suspect, fixOrder, message: head + tail };
  });
}

/** 段の日付欄の DOM id（StageDatesPanel と共有） */
export const stageDateFieldId = (key: keyof ContractMilestones) => `stage-date-${key}`;

/** 指定段の日付欄へスクロールしてフォーカス */
export function focusStageDateField(key: keyof ContractMilestones): void {
  const el = document.getElementById(stageDateFieldId(key));
  if (!el) return;
  el.scrollIntoView?.({ behavior: "smooth", block: "center" });
  el.querySelector("input")?.focus();
}
