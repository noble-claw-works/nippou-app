/**
 * currentStage.ts — 案件の「現在ステージ」の単一の真実（D-4）
 *
 * 案件詳細のヘッダは opp.stage（computeOpportunityProgress が書いた保存値）を表示する。
 * 一覧（タブ・カード・集計）が日付からの導出（effectiveStage）だけを見ていると、
 * 「ステージ変更（今日付）→ 過去日の日報で次段」のように日付が逆順になったとき
 * 詳細と一覧が食い違う（例: 提案日 12/01・修正日 05/11 → 日付導出は『提案』）。
 *
 * ルール:
 *   - 進捗記録（stageHistory に source 付きの記録）がある案件
 *       → computeOpportunityProgress が書いた opp.stage を正とする
 *   - 記録が無い案件（既存 seed 等）→ 従来どおり日付導出 effectiveStage
 */
import type { Opportunity, OpportunityStage } from "../types";
import { effectiveStage, normalizeStage } from "./opportunityStage";

/** 進捗の正規経路（ステージ変更 or 日報）で段が記録されたことがあるか */
export function hasProgressRecord(opp: Opportunity): boolean {
  return (opp.stageHistory ?? []).some((h) => h.source != null);
}

/** 一覧・詳細・集計で共通に使う現在ステージ */
export function currentStage(opp: Opportunity): OpportunityStage {
  if (hasProgressRecord(opp)) return normalizeStage(opp.stage);
  return effectiveStage(opp);
}
