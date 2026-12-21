// =====================================================
// シードデータ — マイワーク用ダミー案件（霧島 遥・u1）「契約が近い商品」を多めに見せる
//  営業実績・ダッシュボードの数字が動くことは主上承認済み（2026-12-21 14:40）。乱数なし。
//  契約予定日は今日(f)基準: 今週3件（f(2)/f(4)/f(5)）・2週間以内の残り2件（f(9)/f(12)）
// =====================================================
import type { ConfidenceUnified, Opportunity, ProductCategory, Task } from "../../types";
import { d, f } from "./helpers";
import { mkOpp } from "./opportunities-helpers";

let seq = 0;
/** 商品タスク。done なら完了済み（n/m の n に数える） */
function pt(productId: string, title: string, due: string, done = false): Task {
  seq += 1;
  return {
    id: `tsk_mwd${seq}`,
    title,
    done,
    ...(done ? { doneDate: d(1), doneBy: "u1" } : {}),
    dueDate: due,
    ownerId: "u1",
    priority: "medium",
    rolledOver: false,
    scope: "product",
    productId,
    createdAt: d(8) + "T09:00:00",
  };
}

interface Spec {
  id: string;
  hh: string;
  person?: string;
  title: string;
  conf: ConfidenceUnified;
  ppId: string;
  cat: ProductCategory;
  name: string;
  insurer: string;
  premium: number;
  comm: number;
  contractDate: string;
  tasks: Task[];
}

function build(s: Spec): Opportunity {
  return mkOpp(s.id, s.hh, "u1", s.title, "contract_pending", "open", {
    ...(s.person ? { contractorPersonId: s.person } : {}),
    productCategories: [s.cat],
    proposalProducts: [
      {
        id: s.ppId,
        productCategory: s.cat,
        productName: s.name,
        insurer: s.insurer,
        insuredPersonId: s.person ?? "",
        monthlyPremium: s.premium,
        firstYearCommission: s.comm,
        memo: "マイワーク用ダミー",
        stage: "contract_pending",
        milestones: {
          firstConsultDate: d(30),
          proposalDate: d(10),
          applicationDate: s.contractDate,
        },
      },
    ],
    needsAnalysisDone: true,
    illustrationProvided: true,
    confidence: s.conf,
    nextAction: "申込書の最終確認",
    nextActionDate: f(1),
    stageHistory: [
      { stage: "first_consult", changedAt: d(30) + "T09:00:00", changedByUserId: "u1" },
      { stage: "proposed", changedAt: d(10) + "T10:00:00", changedByUserId: "u1" },
      { stage: "contract_pending", changedAt: d(2) + "T10:00:00", changedByUserId: "u1" },
    ],
    tags: ["マイワークダミー"],
    memo: "マイワーク表示用ダミー案件",
    tasks: s.tasks,
  });
}

export const OPP_DATA_MYWORK_DUMMY: Opportunity[] = [
  // ── 今週契約予定（3件）──
  build({
    id: "opp_mw1", hh: "c5", person: "p_c5_head", title: "山田工業 事業用火災保険 新規", conf: "S",
    ppId: "pp_mw1", cat: "fire", name: "企業総合保険", insurer: "東京海上日動",
    premium: 38000, comm: 91200, contractDate: f(2),
    tasks: [
      pt("pp_mw1", "見積内容の最終確認", f(0), true),
      pt("pp_mw1", "申込書へ社印をもらう", f(1), true),
      pt("pp_mw1", "保険料の振込案内", f(2)),
    ],
  }),
  build({
    id: "opp_mw2", hh: "c4", person: "p_c4_head", title: "水野家 医療保険 新規", conf: "A",
    ppId: "pp_mw2", cat: "medical", name: "メディカルKit R", insurer: "オリックス生命",
    premium: 3800, comm: 22800, contractDate: f(4),
    tasks: [
      pt("pp_mw2", "告知書の記入サポート", f(2)),
      pt("pp_mw2", "診査の日程を確定", f(3)),
      pt("pp_mw2", "申込書へ署名をもらう", f(4)),
      pt("pp_mw2", "本人確認書類の受領", f(1), true),
    ],
  }),
  build({
    id: "opp_mw3", hh: "c2", person: "p_c2_head", title: "齋藤家 自動車保険 乗換", conf: "S",
    ppId: "pp_mw3", cat: "auto", name: "タフ・くるまの保険", insurer: "東京海上日動",
    premium: 9200, comm: 33100, contractDate: f(5),
    tasks: [
      pt("pp_mw3", "車検証の写しを受領", f(0), true),
      pt("pp_mw3", "等級継承の確認", f(1), true),
      pt("pp_mw3", "契約書類を郵送", f(3), true),
      pt("pp_mw3", "初回保険料の口座確認", f(4), true),
      pt("pp_mw3", "契約内容の説明", f(5)),
    ],
  }),
  // ── 2週間以内（今週を除く2件）──
  build({
    id: "opp_mw4", hh: "c8", person: "p_c8_head", title: "高橋家 学資保険 新規", conf: "A",
    ppId: "pp_mw4", cat: "life", name: "学資保険ふやしてそなえ", insurer: "日本生命",
    premium: 15000, comm: 54000, contractDate: f(9),
    tasks: [
      pt("pp_mw4", "お子様の被保険者情報を確認", f(7)),
      pt("pp_mw4", "申込書の送付", f(8)),
    ],
  }),
  build({
    id: "opp_mw5", hh: "c1", person: "p_c1_head", title: "GILSON家 火災保険 新規", conf: "A",
    ppId: "pp_mw5", cat: "fire", name: "住まいの保険（火災）", insurer: "損保ジャパン",
    premium: 6400, comm: 25600, contractDate: f(12),
    tasks: [
      pt("pp_mw5", "建物の評価額を確認", f(6), true),
      pt("pp_mw5", "地震保険の付帯を確認", f(9)),
      pt("pp_mw5", "申込書へ署名をもらう", f(11)),
    ],
  }),
];
