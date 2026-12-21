// =====================================================
// シードデータ — 商談案件 (Opportunity) barrel
// =====================================================
import type { Opportunity } from "../../types";
import { OPP_DATA_1_3 } from "./opportunities-1";
import { OPP_DATA_4_5 } from "./opportunities-2";
import { OPP_DATA_6_8 } from "./opportunities-3";
import { OPP_DATA_9_DEMO1 } from "./opportunities-4";
import { OPP_DATA_MYWORK_DUMMY } from "./opportunities-mywork";
import { withMyWorkDummy } from "./my-work-opps";
import { moveOppContractDatesToProducts } from "../../utils/productDates";

// 案件単位の契約予定日・契約日・成立日は商品ごとに持つ（2026-12-21）。seed 原本の案件側の値は商品へ移して公開する
export const OPPORTUNITIES: Opportunity[] = [
  ...OPP_DATA_1_3,
  ...OPP_DATA_4_5,
  ...OPP_DATA_6_8,
  ...OPP_DATA_9_DEMO1,
  ...OPP_DATA_MYWORK_DUMMY, // マイワーク「契約が近い商品」用の霧島 遥ダミー（営業実績に反映）
].map(moveOppContractDatesToProducts).map(withMyWorkDummy); // マイワーク提案用ダミー（霧島 遥）はタスク等のみ重ねる
