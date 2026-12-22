/**
 * currentStage.ts — 案件の「現在ステージ」の単一の真実（D-4）
 *
 * ステージは手動で変更しない（2026-12-21 主上）。活動の記録（日報・商談活動報告）が
 * milestones の日付を入れ、computeOpportunityProgress が日付から opp.stage を自動で書く。
 *
 * ルール:
 *   - 進捗記録（stageHistory に source 付き）がある案件 → 自動で書かれた opp.stage
 *   - 記録が無い案件（既存 seed 等）→ 日付導出 effectiveStage（保存 stage と食い違えば日付が優先）
 *   - 失注は日付で決まらないため stage=lost を優先（案件詳細「失注にする」）
 */
import type { Opportunity, OpportunityStage } from "../types";
import { effectiveStage, normalizeStage } from "./opportunityStage";
import { opportunityOutcome } from "./opportunityOutcome";

/** 進捗の正規経路（日報の活動）で段が記録されたことがあるか */
export function hasProgressRecord(opp: Opportunity): boolean {
  return (opp.stageHistory ?? []).some((h) => h.source != null);
}

/** 一覧・詳細・集計で共通に使う現在ステージ */
export function currentStage(opp: Opportunity): OpportunityStage {
  if (hasProgressRecord(opp)) {
    // WP-A: 成約（全商品成立）のときだけ issued。保存 stage が issued でも成約でなければ日付導出へ
    const saved = normalizeStage(opp.stage);
    if (saved !== "issued") return saved;
    return opportunityOutcome(opp) === "won" ? "issued" : effectiveStage(opp);
  }
  return effectiveStage(opp);
}

/** 保存された stage が自動判定と食い違っているか（監査用。データは書き換えない） */
export function isStageMismatch(opp: Opportunity): boolean {
  return normalizeStage(opp.stage) !== currentStage(opp);
}
