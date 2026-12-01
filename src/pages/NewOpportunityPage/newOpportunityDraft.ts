// newOpportunityDraft.ts — 新規案件作成（3ペイン）の入力下書きと純関数
// 11/08 指示書 design.md §5。画面状態に依存しない計算だけを置き、単体テストで固定する。

import type { ContractMilestones, OpportunityStage, ProductCategory, ProposalProduct, ConfidenceUnified } from '../../types';
import type { AppState } from '../../store/_internal/types';
import { format } from 'date-fns';
import { normalizeStage, STAGE_MILESTONE_KEY } from '../../utils/opportunityStage';
import { getMilestoneOrderWarnings } from '../../utils/householdBatchEntry';

export const INITIAL_STAGES: OpportunityStage[] = [
  'first_consult', 'lifeplan', 'proposed',
];

export interface OpportunityDraft {
  title: string;
  ownerId: string;
  stage: OpportunityStage;
  targetPersonIds: string[];
  categories: ProductCategory[];
  proposalProducts: ProposalProduct[];
  confidence: ConfidenceUnified | '';
  /** チャネル（葉の SalesChannel.id）。世帯選択時に世帯の channelId が既定で入る */
  channelId: string;
  /** G3: チャネル「その他」選択時の自由記述 */
  channelOtherText?: string;
  /** ユーザーが手で変更したか。true の間は世帯切替で上書きしない */
  channelTouched: boolean;
  memo: string;
  /** D3: 前段の日付の手入力（現ステージの進入日は作成時に自動記録） */
  milestones: ContractMilestones;
  /** ゲートA D-1: 商談日（伝票の日付・既定=今日・過去日可）。初期ステージの到達日・履歴・初回活動に使う */
  consultDate: string;
}

export type AddOpportunityInput = Parameters<AppState['addOpportunity']>[0];

export function makeInitialDraft(ownerId: string): OpportunityDraft {
  return {
    title: '',
    ownerId,
    stage: 'first_consult',
    targetPersonIds: [],
    categories: [],
    proposalProducts: [],
    confidence: '',
    channelId: '',
    channelTouched: false,
    memo: '',
    milestones: {},
    consultDate: format(new Date(), 'yyyy-MM-dd'),
  };
}

/** 世帯の channelId を既定値として下書きに入れる（手動変更済みなら据え置き・同値なら同一参照） */
export function applyHouseholdChannelDefault(
  d: OpportunityDraft,
  householdChannelId: string | undefined,
): OpportunityDraft {
  if (d.channelTouched) return d;
  const next = householdChannelId ?? '';
  return d.channelId === next ? d : { ...d, channelId: next };
}

/** 担当者の初期値: ログイン中ユーザーが一覧にいればその人、いなければ先頭（旧フォームと同じ） */
export function resolveDefaultOwnerId(currentUserId: string, users: { id: string }[]): string {
  return users.some(u => u.id === currentUserId) ? currentUserId : (users[0]?.id ?? currentUserId);
}

/** 世帯切替の確認が要るか。担当者・初期ステージは既定値のままでも入るので数えない */
export function isDraftDirty(d: OpportunityDraft): boolean {
  return (
    d.title.trim() !== '' ||
    d.targetPersonIds.length > 0 ||
    d.categories.length > 0 ||
    d.proposalProducts.length > 0 ||
    d.confidence !== '' ||
    d.channelTouched ||
    Object.keys(d.milestones).length > 0 ||
    d.memo.trim() !== ''
  );
}

/** 作成前の検証。問題が無ければ null */
export function validateDraft(d: OpportunityDraft, householdId: string): string | null {
  if (!householdId) return '世帯を選択してください';
  if (!d.title.trim()) return '案件名は必須です';
  if (!d.ownerId) return '担当者は必須です';
  return validateConsultDate(d);
}

/** D-2: 未保存フォームの商品を一覧へ反映（'add' は末尾追加、それ以外は同 id を置換） */
export function mergePendingProduct(products: ProposalProduct[], editing: string, p: ProposalProduct): ProposalProduct[] {
  return editing === 'add' ? [...products, p] : products.map(x => (x.id === p.id ? p : x));
}

/** 商談日の検証: 必須・未来日不可・前段の日付 ≤ 商談日（MILESTONE_ORDER の順序検証に合わせる） */
export function validateConsultDate(d: Pick<OpportunityDraft, 'consultDate' | 'stage' | 'milestones'>, today: string = format(new Date(), 'yyyy-MM-dd')): string | null {
  if (!d.consultDate) return '商談日を入力してください';
  if (d.consultDate > today) return '商談日に未来の日付は入れられません';
  const warnings = getMilestoneOrderWarnings(draftMilestones(d));
  if (warnings.length > 0) {
    const w = warnings[0];
    return `${w.earlierLabel}は${w.laterLabel}より前の日付にしてください`;
  }
  return null;
}

/** F1: 同じ日に複数の段階を進めたときの案内（初期ステージが初回相談より後のとき表示） */
export const SAME_DAY_STAGES_HINT = '同じ日に複数の段階を進めた場合は、最後の段階を選び、前段の日付に同じ日を入れてください';

/**
 * F1: 前段の日付欄に表示・保存する値。初回相談日が空欄なら商談日を既定値にする
 * （新規案件は必ず初回相談を経ている。LP提案等は飛ばすことがあるので空欄のまま）。
 */
export function priorStageDate(
  d: Pick<OpportunityDraft, 'consultDate' | 'stage' | 'milestones'>,
  key: keyof ContractMilestones,
): string {
  const v = d.milestones[key];
  // '' は利用者が明示的にクリアした印（既定値を入れ直さない）
  if (v !== undefined) return v;
  if (key === 'firstConsultDate' && normalizeStage(d.stage) !== 'first_consult') return d.consultDate ?? '';
  return '';
}

/** 前段の日付＋初期ステージの到達日（＝商談日）。前段で初期ステージ以降のキーは入れない */
export function draftMilestones(d: Pick<OpportunityDraft, 'consultDate' | 'stage' | 'milestones'>): ContractMilestones {
  const key = STAGE_MILESTONE_KEY[normalizeStage(d.stage)];
  const filled = Object.fromEntries(Object.entries(d.milestones).filter(([, v]) => !!v)) as ContractMilestones;
  if (!d.consultDate) return filled;
  const fc = priorStageDate(d, 'firstConsultDate');
  return { ...filled, ...(fc ? { firstConsultDate: fc } : {}), [key]: d.consultDate };
}

/** addOpportunity に渡す入力（3ペイン化前の旧フォームの作成処理と同じ組み立て） */
export function buildOpportunityInput(d: OpportunityDraft, householdId: string): AddOpportunityInput {
  const productCategories = Array.from(
    new Set<ProductCategory>([...d.categories, ...d.proposalProducts.map(p => p.productCategory)])
  );
  return {
    householdId,
    ownerId: d.ownerId,
    title: d.title.trim(),
    stage: d.stage,
    status: 'open',
    targetPersonIds: d.targetPersonIds,
    productCategories,
    proposalProducts: d.proposalProducts,
    ...(d.confidence ? { confidence: d.confidence } : {}),
    ...(d.channelId ? { channelId: d.channelId } : {}),
    ...(d.channelId && d.channelOtherText?.trim() ? { channelOtherText: d.channelOtherText.trim() } : {}),
    needsAnalysisDone: false,
    illustrationProvided: false,
    tags: [],
    memo: d.memo.trim(),
    ...(Object.keys(draftMilestones(d)).length ? { milestones: draftMilestones(d) } : {}),
  };
}

export function sumMonthlyPremium(products: ProposalProduct[]): number {
  return products.reduce((sum, p) => sum + (p.monthlyPremium || 0), 0);
}

export function formatMonthlyTotal(n: number): string {
  return `合計月払 ¥${n.toLocaleString('ja-JP')} / 月`;
}

/** 配列に含まれていれば外し、無ければ足す */
export function toggleIn<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter(x => x !== item) : [...list, item];
}

/** D8: 世帯に属さない対象者・商品の被保険者/契約者を外す（世帯切替の取りこぼし防止）。変化が無ければ同一参照 */
export function pruneDraftToHousehold(d: OpportunityDraft, memberIds: string[]): OpportunityDraft {
  const ok = new Set(memberIds);
  const targets = d.targetPersonIds.filter(id => ok.has(id));
  const products = d.proposalProducts.map(p => {
    const badInsured = p.insuredPersonId && !ok.has(p.insuredPersonId);
    const badContractor = p.contractorPersonId && !ok.has(p.contractorPersonId);
    if (!badInsured && !badContractor) return p;
    return {
      ...p,
      insuredPersonId: badInsured ? '' : p.insuredPersonId,
      contractorPersonId: badContractor ? undefined : p.contractorPersonId,
    };
  });
  const productsChanged = products.some((p, i) => p !== d.proposalProducts[i]);
  if (targets.length === d.targetPersonIds.length && !productsChanged) return d;
  return { ...d, targetPersonIds: targets, proposalProducts: products };
}

/**
 * F1: 対象者チップのトグル。世帯名と同名の世帯主（世帯登録時の仮の世帯主＝プレースホルダー）は、
 * 個別の世帯員を選んだ時点で自動的に選択解除する。プレースホルダー自身を選んだ場合は他を外す。
 */
export function toggleTargetPerson(
  ids: string[],
  personId: string,
  persons: { id: string; name: string; relation?: string }[],
  householdName: string | undefined,
): string[] {
  const isPlaceholder = (id: string) => {
    const p = persons.find(x => x.id === id);
    return !!p && !!householdName && p.relation === 'head' && p.name.trim() === householdName.trim() && persons.length > 1;
  };
  if (ids.includes(personId)) return ids.filter(id => id !== personId);
  if (isPlaceholder(personId)) return [personId];
  return [...ids.filter(id => !isPlaceholder(id)), personId];
}
