// newOpportunityDraft.ts — 新規案件作成（3ペイン）の入力下書きと純関数
// 11/08 指示書 design.md §5。画面状態に依存しない計算だけを置き、単体テストで固定する。

import type { ContractMilestones, OpportunityStage, ProductCategory, ProposalProduct, ConfidenceUnified } from '../../types';
import type { AppState } from '../../store/_internal/types';
import { format } from 'date-fns';
import { normalizeStage, STAGE_MILESTONE_KEY, STAGE_ORDER_7 } from '../../utils/opportunityStage';
import { PRODUCT_CATEGORY_LABELS } from '../../components/opportunity/proposalProductMeta';
import { getMilestoneOrderWarnings, DEFAULT_CONFIDENCE } from '../../utils/householdBatchEntry';

export const INITIAL_STAGES: OpportunityStage[] = [
  'first_consult', 'lifeplan', 'proposed',
];

export interface OpportunityDraft {
  title: string;
  /** W7: 案件名を利用者が手で書き換えたか。false の間は世帯・カテゴリから自動入力する */
  titleTouched: boolean;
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
    titleTouched: false,
    ownerId,
    stage: 'first_consult',
    targetPersonIds: [],
    categories: [],
    proposalProducts: [],
    confidence: DEFAULT_CONFIDENCE,
    channelId: '',
    channelTouched: false,
    memo: '',
    milestones: {},
    consultDate: format(new Date(), 'yyyy-MM-dd'),
  };
}

/** W7: 案件名の自動入力値。世帯未選択なら空。カテゴリ複数は「・」区切り、なしは「保険見直し」 */
export function autoTitle(householdName: string | undefined, categories: ProductCategory[]): string {
  const name = householdName?.trim();
  if (!name) return '';
  const labels = categories.map(c => PRODUCT_CATEGORY_LABELS[c]).filter(Boolean);
  return `${name} ${labels.length ? labels.join('・') : '保険'}見直し`;
}

/** W7: 案件名を自動入力で更新（手入力済みなら据え置き・同値なら同一参照） */
export function applyAutoTitle(d: OpportunityDraft, householdName: string | undefined): OpportunityDraft {
  if (d.titleTouched) return d;
  const next = autoTitle(householdName, d.categories);
  return d.title === next ? d : { ...d, title: next };
}

/** W10b: 世帯切替で下書きを初期化する時、手入力した案件名（titleTouched）は残す */
export function resetDraftKeepingTitle(prev: OpportunityDraft, ownerId: string): OpportunityDraft {
  const initial = makeInitialDraft(ownerId);
  return prev.titleTouched ? { ...initial, title: prev.title, titleTouched: true } : initial;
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
    d.titleTouched ||
    d.targetPersonIds.length > 0 ||
    d.categories.length > 0 ||
    d.proposalProducts.length > 0 ||
    (d.confidence !== '' && d.confidence !== DEFAULT_CONFIDENCE) ||
    d.channelTouched ||
    Object.keys(d.milestones).length > 0 ||
    d.memo.trim() !== ''
  );
}

/** 作成前の検証。問題が無ければ null */
export function validateDraft(d: OpportunityDraft, householdId: string): string | null {
  return validateDraftAll(d, householdId)[0]?.message ?? null;
}

/** W10c: 不足を全部返す（作成エラー欄で一度に列挙し、先頭の欄へフォーカスするため）。field は欄の DOM 識別 */
export type DraftIssueField = 'household' | 'title' | 'owner' | 'confidence' | 'channel' | 'consult-date';
export interface DraftIssue { field: DraftIssueField; message: string }
export function validateDraftAll(d: OpportunityDraft, householdId: string): DraftIssue[] {
  const out: DraftIssue[] = [];
  if (!householdId) out.push({ field: 'household', message: '世帯を選択してください' });
  if (!d.title.trim()) out.push({ field: 'title', message: '案件名は必須です' });
  if (!d.ownerId) out.push({ field: 'owner', message: '担当者は必須です' });
  if (!d.confidence) out.push({ field: 'confidence', message: '確度を選んでください' });
  if (!d.channelId || (d.channelId === 'ch_other' && !d.channelOtherText?.trim())) {
    out.push({ field: 'channel', message: 'チャネルを選んでください' });
  }
  const consult = validateConsultDate(d);
  if (consult) out.push({ field: 'consult-date', message: consult });
  return out;
}

/** W10c: 作成エラー欄の文言（複数は「／」でつなぐ） */
export function joinDraftIssues(issues: DraftIssue[]): string {
  return issues.map(i => i.message).join('／');
}

/** W10c: 不足欄の DOM id（先頭の欄へフォーカスする用）。チャネルは中の最初の操作要素へ */
export const DRAFT_FIELD_DOM_ID: Record<DraftIssueField, string> = {
  household: 'no-household',
  title: 'no-title',
  owner: 'no-owner',
  confidence: 'no-confidence',
  channel: 'no-channel',
  'consult-date': 'no-consult-date',
};
export function focusDraftField(field: DraftIssueField | undefined, prefix = 'no'): void {
  if (!field) return;
  const base = DRAFT_FIELD_DOM_ID[field].replace(/^no-/, prefix + '-');
  const el = document.getElementById(base);
  if (!el) return;
  const target = /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName)
    ? el
    : (el.querySelector('select,input,button,textarea') as HTMLElement | null);
  target?.focus?.({ preventScroll: true });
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
  // W7: 初期ステージより前の各段は商談日が既定（商談日を変えると手で触っていない前段は追従）
  const idx = STAGE_ORDER_7.indexOf(normalizeStage(d.stage) as (typeof STAGE_ORDER_7)[number]);
  const isPrior = STAGE_ORDER_7.slice(0, Math.max(idx, 0)).some(st => STAGE_MILESTONE_KEY[st] === key);
  if (isPrior) return d.consultDate ?? '';
  return '';
}

/** 前段の日付＋初期ステージの到達日（＝商談日）。前段で初期ステージ以降のキーは入れない */
export function draftMilestones(d: Pick<OpportunityDraft, 'consultDate' | 'stage' | 'milestones'>): ContractMilestones {
  const key = STAGE_MILESTONE_KEY[normalizeStage(d.stage)];
  const filled = Object.fromEntries(Object.entries(d.milestones).filter(([, v]) => !!v)) as ContractMilestones;
  if (!d.consultDate) return filled;
  const idx = STAGE_ORDER_7.indexOf(normalizeStage(d.stage) as (typeof STAGE_ORDER_7)[number]);
  const priors: ContractMilestones = {};
  for (const st of STAGE_ORDER_7.slice(0, Math.max(idx, 0))) {
    const k = STAGE_MILESTONE_KEY[st];
    const v = priorStageDate(d, k);
    if (v) priors[k] = v;
  }
  return { ...filled, ...priors, [key]: d.consultDate };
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
