// createHouseholdWithHead.ts — 新規世帯と世帯主を 1 回で登録する
// 11/08 指示書 design.md §5（A3）。新規案件作成①ペインのインライン新規世帯フォームから使う。
// エリアは未入力で作り、顧客一覧・カルテでは「未設定」等の既存表示に任せる。

import type { AppState } from "../store/_internal/types";
import type { CustomerType } from "../types/core";
import type { Person } from "../types/household";
import { suggestHouseholdName } from "./householdPlaceholder";

export interface CreateHouseholdDeps {
  addCustomer: AppState["addCustomer"];
  addPerson: AppState["addPerson"];
  updateCustomer: AppState["updateCustomer"];
}

export interface CreateHouseholdInput {
  /** 世帯名（空なら headName から「姓+家」を補完） */
  name: string;
  /**
   * G5: 世帯主氏名。指定時は世帯名と分離し、空なら人を作らない（世帯のみ作成）。
   * 未指定(undefined)は旧挙動（世帯名＝世帯主氏名）。
   */
  headName?: string;
  headKana?: string;
  headBirthDate?: string;
  headGender?: Person["gender"];
  type: CustomerType;
  primaryUserId: string;
  /** 世帯主年収(万円)。任意 (B6) */
  annualIncome?: number;
  /** W6b: 世帯側の任意項目（顧客一覧・日報モーダルの入力をそのまま渡す） */
  area?: string;
  memo?: string;
  familyMemo?: string;
  tags?: string[];
  channelId?: string;
}

/** W6b 裁定④: 新規世帯で世帯主（法人は代表者）が空のときの文言（全経路共通） */
export const HEAD_NAME_REQUIRED_MESSAGE = "世帯主の氏名を入れてください";

/** W6b: 区分に応じた世帯主欄の呼び名。法人は「代表者/世帯主」（relation は同じ head） */
export function headNameLabel(type: CustomerType | string | undefined): string {
  return type === "corporate" ? "代表者/世帯主の氏名" : "世帯主の氏名";
}

/** 世帯→世帯主の順に登録し、世帯主 id を世帯に書き戻す。名前が空なら何もせず null */
export function createHouseholdWithHead(
  deps: CreateHouseholdDeps,
  input: CreateHouseholdInput,
): string | null {
  const hasHeadField = input.headName !== undefined;
  const headName = hasHeadField ? input.headName!.trim() : input.name.trim();
  const name = input.name.trim() || suggestHouseholdName(headName);
  if (!name) return null;
  try {
    const household = deps.addCustomer({
      name,
      type: input.type,
      area: input.area ?? "",
      primaryUserId: input.primaryUserId,
      familyMemo: input.familyMemo ?? "",
      tags: input.tags ?? [],
      memo: input.memo ?? "",
      status: "active",
      ...(input.channelId ? { channelId: input.channelId } : {}),
    });
    if (!headName) return household.id; // 世帯主氏名が空: 人は作らない
    const head = deps.addPerson(household.id, {
      name: headName,
      relation: "head",
      memo: "",
      ...(hasHeadField ? { nameConfirmed: true } : {}),
      ...(input.headKana ? { kana: input.headKana } : {}),
      ...(input.headBirthDate ? { birthDate: input.headBirthDate } : {}),
      ...(input.headGender ? { gender: input.headGender } : {}),
      ...(input.annualIncome !== undefined
        ? { annualIncome: input.annualIncome }
        : {}),
    });
    deps.updateCustomer(household.id, { headPersonId: head.id });
    return household.id;
  } catch {
    return null;
  }
}
