// w7OpportunityCreate.test.ts — W7 案件登録改修（案件名自動/前段日付/必須/商品マスタ）
import { describe, it, expect } from 'vitest';
import {
  makeInitialDraft, autoTitle, applyAutoTitle, validateDraft, priorStageDate, draftMilestones, isDraftDirty,
} from '../pages/NewOpportunityPage/newOpportunityDraft';
import { INITIAL_INSURANCE_PRODUCTS } from '../data/insuranceProducts';
import { INITIAL_INSURANCE_COMPANIES } from '../data/insuranceCompanies';
import { mergeInsuranceProducts } from '../utils/insurerMatch';
import { useAppStore } from '../store';

describe('W7 案件名の自動入力', () => {
  it('世帯名＋カテゴリ。なしは「保険見直し」、世帯未選択は空', () => {
    expect(autoTitle('田中家', [])).toBe('田中家 保険見直し');
    expect(autoTitle('田中家', ['life', 'medical'])).toBe('田中家 生命保険・医療保険見直し');
    expect(autoTitle(undefined, ['life'])).toBe('');
  });
  it('手入力後(titleTouched)は上書きしない・同値は同一参照', () => {
    const d = makeInitialDraft('u1');
    const a = applyAutoTitle(d, '田中家');
    expect(a.title).toBe('田中家 保険見直し');
    expect(applyAutoTitle(a, '田中家')).toBe(a);
    const t = { ...d, title: '自分の名前', titleTouched: true };
    expect(applyAutoTitle(t, '田中家')).toBe(t);
  });
  it('自動入力だけでは dirty にならない', () => {
    expect(isDraftDirty(applyAutoTitle(makeInitialDraft('u1'), '田中家'))).toBe(false);
  });
});

describe('W7 前段の日付は商談日が既定', () => {
  const base = { ...makeInitialDraft('u1'), consultDate: '2026-05-11', stage: 'proposed' as const };
  it('前段全てが商談日、手でクリア(空文字)したら追従しない', () => {
    expect(priorStageDate(base, 'lifePlanDate')).toBe('2026-05-11');
    expect(priorStageDate({ ...base, milestones: { lifePlanDate: '' } }, 'lifePlanDate')).toBe('');
    expect(draftMilestones({ ...base, milestones: { lifePlanDate: '' } }).lifePlanDate).toBeUndefined();
  });
  it('初期ステージ以降は既定なし', () => {
    expect(priorStageDate(base, 'contractDate' as never)).toBe('');
  });
});

describe('W7 確度・チャネル必須', () => {
  it('順にエラー', () => {
    const d = { ...makeInitialDraft('u1'), title: 'x', confidence: '' as const };
    expect(validateDraft(d, 'c1')).toBe('確度を選んでください');
    expect(validateDraft({ ...d, confidence: 'A' }, 'c1')).toBe('チャネルを選んでください');
    expect(validateDraft({ ...d, confidence: 'A', channelId: 'ch_x' }, 'c1')).toBeNull();
  });
});

describe('W7 保険商品マスタ', () => {
  it('初期データは全保険会社に2件以上・id一意・insurerId整合', () => {
    const ids = new Set(INITIAL_INSURANCE_PRODUCTS.map(p => p.id));
    expect(ids.size).toBe(INITIAL_INSURANCE_PRODUCTS.length);
    for (const c of INITIAL_INSURANCE_COMPANIES) {
      expect(INITIAL_INSURANCE_PRODUCTS.filter(p => p.insurerId === c.id).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('mergeInsuranceProducts は冪等で保存済みを優先', () => {
    const stored = [{ ...INITIAL_INSURANCE_PRODUCTS[0], name: '改名' }];
    const m = mergeInsuranceProducts(stored, INITIAL_INSURANCE_PRODUCTS);
    expect(m[0].name).toBe('改名');
    expect(m.length).toBe(INITIAL_INSURANCE_PRODUCTS.length);
    expect(mergeInsuranceProducts(m, INITIAL_INSURANCE_PRODUCTS)).toBe(m);
  });
  it('ストア: 追加・更新・無効化', () => {
    const s = useAppStore.getState();
    const p = s.addInsuranceProduct({ insurerId: 'ic_01', name: 'テスト商品', isActive: true, order: 99 });
    useAppStore.getState().updateInsuranceProduct(p.id, { name: 'テスト商品2' });
    useAppStore.getState().setInsuranceProductActive(p.id, false);
    const got = useAppStore.getState().insuranceProducts.find(x => x.id === p.id)!;
    expect(got.name).toBe('テスト商品2');
    expect(got.isActive).toBe(false);
  });
});
