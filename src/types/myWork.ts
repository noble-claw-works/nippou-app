// =====================================================
// myWork.ts — 「マイワーク」画面専用の型（提案用ダミー。既存の型は変更しない）
// =====================================================

/** アポイントの種別 */
export type AppointmentKind =
  | "first_consult"
  | "proposal"
  | "contract"
  | "follow_call"
  | "checkup";

export const APPOINTMENT_KIND_LABELS: Record<AppointmentKind, string> = {
  first_consult: "初回面談",
  proposal: "提案",
  contract: "契約手続き",
  follow_call: "フォロー電話",
  checkup: "保険見直し",
};

/**
 * アポイント（予定）。本番では Appointment テーブルが必要（所見は報告に記載）。
 * 顧客は世帯名の文字列でも持てる（ダミー用）。案件に紐づく場合のみ opportunityId を持つ。
 */
export interface MyAppointment {
  id: string;
  ownerId: string; // User.id
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  kind: AppointmentKind;
  householdName: string;
  householdId?: string;
  opportunityId?: string;
  place?: string; // 訪問先・来店先など
  online?: boolean; // true のときオンライン
}
