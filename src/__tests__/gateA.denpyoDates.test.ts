// =====================================================
// gateA.denpyoDates.test.ts — ゲートA: 伝票の商談日が全経路で正になること＋リロード後も残ること
//  No.001→002→003（04/06・05/12・05/13）／No.007→008→009（05/12 手修正・06/22 ステージ変更）
// =====================================================
import { describe, it, expect, beforeEach, vi } from "vitest";
import { collectOpportunityActivities } from "../utils/opportunityActivities";
import { buildOpportunityInput, makeInitialDraft } from "../pages/NewOpportunityPage/newOpportunityDraft";

type Store = typeof import("../store");

async function freshStore(): Promise<Store["useAppStore"]> {
  vi.resetModules();
  return (await import("../store")).useAppStore;
}

function draftFor(consultDate: string, title: string) {
  return {
    ...makeInitialDraft("u1"),
    title,
    consultDate,
    productCategories: ["life" as const],
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

describe("伝票 No.001→002→003（商談日 04/06 → 提案 05/12 → 修正 05/13）", () => {
  it("作成時の商談日が初回相談日・ステージ履歴・初回活動に入り、報告日ごとに活動が並ぶ", async () => {
    const store = await freshStore();
    const s = () => store.getState();
    const o = s().addOpportunity(buildOpportunityInput(draftFor("2026-04-06", "No.001"), "hh1"));
    expect(o.milestones?.firstConsultDate).toBe("2026-04-06");
    expect(o.stageHistory[0].changedAt.slice(0, 10)).toBe("2026-04-06");
    let acts = collectOpportunityActivities(s().reports, o.id);
    expect(acts.map((a) => a.date)).toEqual(["2026-04-06"]);
    expect(acts[0].timeUnspecified).toBe(true);

    for (const [date, reached] of [["2026-05-12", { proposal: true }], ["2026-05-13", { revision: true }]] as const) {
      const r = s().addOppActivityReport({
        opportunityId: o.id, userId: "u1", reportDate: date, activityType: "visit", summary: "伝票", reachedMilestones: reached,
      } as never);
      s().syncOppReportToNippou(r.id);
    }
    const a = s().opportunities.find((x) => x.id === o.id)!;
    expect(a.stage).toBe("revising");
    expect(a.milestones).toMatchObject({ firstConsultDate: "2026-04-06", proposalDate: "2026-05-12", revisionDate: "2026-05-13" });
    expect(a.stageHistory.map((h) => h.changedAt.slice(0, 10))).toEqual(["2026-04-06", "2026-05-12", "2026-05-13"]);
    acts = collectOpportunityActivities(s().reports, o.id);
    // 報告ブロック＋ステージ変更ブロックが報告日（＝伝票の商談日）に付く。日付の新しい順
    const uniq = (xs: { date: string }[]) => [...new Set(xs.map((x) => x.date))];
    expect(uniq(acts)).toEqual(["2026-05-13", "2026-05-12", "2026-04-06"]);
    expect(acts.length).toBe(5);
    expect(acts.every((x) => x.timeUnspecified)).toBe(true);

    // リロード（store 再生成＋localStorage 復元）後も活動履歴・日付が残る
    const reloaded = await freshStore();
    const r = reloaded.getState();
    expect(uniq(collectOpportunityActivities(r.reports, o.id))).toEqual(["2026-05-13", "2026-05-12", "2026-04-06"]);
    expect(collectOpportunityActivities(r.reports, o.id).length).toBe(5);
    expect(r.opportunities.find((x) => x.id === o.id)?.milestones).toMatchObject({ firstConsultDate: "2026-04-06", revisionDate: "2026-05-13" });
  });
});

describe("伝票 No.007→008→009（初回相談日を 05/12 に手修正 → 提案 → 06/22 にステージ変更）", () => {
  it("手修正とステージ変更の到達日・活動履歴がリロード後も残る（指摘A・D-1b）", async () => {
    const store = await freshStore();
    const s = () => store.getState();
    const o = s().addOpportunity(buildOpportunityInput(draftFor("2026-05-10", "No.007"), "hh1"));
    // 007: 商談日を 05/10 と誤入力 → 各段の日付で初回相談日を 05/12 に手修正
    s().updateOpportunity(o.id, { milestones: { ...o.milestones, firstConsultDate: "2026-05-12" } });
    // 008: 提案（日報経路）
    const rep = s().addOppActivityReport({
      opportunityId: o.id, userId: "u1", reportDate: "2026-05-13", activityType: "visit", summary: "提案", reachedMilestones: { proposal: true },
    } as never);
    s().syncOppReportToNippou(rep.id);
    // 009: 「ステージを変更」で修正へ（到達日 06/22）
    s().changeOpportunityStage(o.id, "revising", undefined, undefined, { date: "2026-06-22" });

    const check = (st: ReturnType<typeof s>) => {
      const a = st.opportunities.find((x) => x.id === o.id)!;
      expect(a.stage).toBe("revising");
      expect(a.milestones).toMatchObject({ firstConsultDate: "2026-05-12", proposalDate: "2026-05-13", revisionDate: "2026-06-22" });
      expect(a.stageHistory.at(-1)?.changedAt.slice(0, 10)).toBe("2026-06-22");
      const acts = collectOpportunityActivities(st.reports, o.id);
      expect([...new Set(acts.map((x) => x.date))]).toEqual(["2026-06-22", "2026-05-13", "2026-05-10"]);
      expect(acts.length).toBe(4); // 作成・報告・ステージ変更(提案)・ステージ変更(修正)
    };
    check(s());
    const reloaded = await freshStore();
    check(reloaded.getState());
  });

  it("リロードで seed 日報は保存せず、変更分のみ保存される", async () => {
    const store = await freshStore();
    expect(window.localStorage.getItem("nippou.reports.v1")).toBeNull();
    const o = store.getState().addOpportunity(buildOpportunityInput(draftFor("2026-04-06", "x"), "hh1"));
    const saved = JSON.parse(window.localStorage.getItem("nippou.reports.v1") ?? "[]") as { blocks: { opportunityId?: string }[] }[];
    expect(saved.length).toBe(1);
    expect(saved[0].blocks.some((b) => b.opportunityId === o.id)).toBe(true);
  });
});
