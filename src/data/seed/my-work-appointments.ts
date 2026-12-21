// =====================================================
// シードデータ — マイワーク用ダミーのアポイント（決定的・乱数なし）
//  base=今日(YYYY-MM-DD)。全ユーザー u1〜u11 に最低限の予定を持たせる
// =====================================================
import type { AppointmentKind, MyAppointment } from "../../types/myWork";
import { addDaysStr } from "../../utils/myWorkDates";

type Row = [
  offset: number, // 今日からの日数
  start: string,
  end: string,
  kind: AppointmentKind,
  household: string,
  where: string, // "online" ならオンライン
  opp?: string,
  hhId?: string,
];

// 霧島 遥（u1）: 今日4件・明日3件・3日後1件（ブロックに出ない範囲の確認用）
const U1: Row[] = [
  [0, "09:30", "10:30", "first_consult", "山田工業", "山田工業 本社（名古屋市）", undefined, "c5"],
  [0, "11:00", "12:00", "proposal", "KOORO GILSON", "online", "opp1", "c1"],
  [0, "14:00", "15:00", "contract", "暁和化学ゴム", "暁和化学ゴム 会議室", "opp9", "c3"],
  [0, "16:30", "17:00", "follow_call", "高橋 誠", "電話", "opp5", "c8"],
  [1, "10:00", "11:00", "proposal", "齋藤 和久", "齋藤様宅（訪問）", "opp2", "c2"],
  [1, "13:30", "14:30", "checkup", "水野 幸重", "online", undefined, "c4"],
  [1, "15:30", "16:00", "follow_call", "松本 健司", "電話", undefined, "c_demo1"],
  [3, "11:00", "12:00", "first_consult", "新規 田村様（紹介）", "online"],
];

// 他ユーザーの最低限の予定（今日2件・明日1件）
const OTHERS: Record<string, Row[]> = {
  u2: [
    [0, "10:00", "11:00", "proposal", "鈴木 花代", "鈴木様宅（訪問）", undefined, "c6"],
    [0, "15:00", "16:00", "contract", "テクノ精工", "テクノ精工 応接室", undefined, "c7"],
    [1, "11:00", "12:00", "follow_call", "テクノ精工", "電話", undefined, "c7"],
  ],
  u3: [
    [0, "10:30", "11:30", "first_consult", "大鉄工業", "大鉄工業 本社", undefined, "c9"],
    [0, "14:30", "15:30", "proposal", "伊藤 幸子", "online", undefined, "c10"],
    [1, "09:30", "10:30", "checkup", "伊藤 幸子", "来店（支店）", undefined, "c10"],
  ],
};
const GENERIC = ["佐々木 恒一", "中村 美咲", "小林 工務店", "加藤 理恵", "吉田 精機", "山口 啓介"];
for (let i = 4; i <= 11; i++) {
  const n = GENERIC[(i - 4) % GENERIC.length];
  const m = GENERIC[(i - 2) % GENERIC.length];
  OTHERS["u" + i] = [
    [0, "10:00", "11:00", "first_consult", n, "訪問"],
    [0, "15:00", "15:30", "follow_call", m, "電話"],
    [1, "13:00", "14:00", "proposal", n, "online"],
  ];
}

function toAppt(base: string, uid: string, r: Row, idx: number): MyAppointment {
  const [off, start, end, kind, household, where, opp, hhId] = r;
  return {
    id: `apt_${uid}_${idx + 1}`,
    ownerId: uid,
    date: addDaysStr(base, off),
    startTime: start,
    endTime: end,
    kind,
    householdName: household,
    ...(hhId ? { householdId: hhId } : {}),
    ...(opp ? { opportunityId: opp } : {}),
    ...(where === "online" ? { online: true } : { place: where }),
  };
}

export function buildMyWorkAppointments(base: string): MyAppointment[] {
  const out: MyAppointment[] = [];
  U1.forEach((r, i) => out.push(toAppt(base, "u1", r, i)));
  for (const uid of Object.keys(OTHERS)) {
    OTHERS[uid].forEach((r, i) => out.push(toAppt(base, uid, r, i)));
  }
  return out;
}
