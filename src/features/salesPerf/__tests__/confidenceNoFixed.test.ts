// 確度から「確定」を外した仕様のテスト（確定は契約日で判断）
import { describe, it, expect } from 'vitest';
import {
  CONFIDENCE_LIFE_ORDER,
  CONFIDENCE_NONLIFE_ORDER,
  CONFIDENCE_LIFE_LABELS,
  CONFIDENCE_NONLIFE_LABELS,
  CONFIDENCE_AGG_LABELS,
} from '../constants';
import { normalizeContract, normalizeConfidence } from '../lib/contractNormalize';
import { funnelMetrics } from '../lib/salesPerfMetrics';
import type { SalesPerfFilter } from '../types';

describe('確度の選択肢に「確定」が出ない', () => {
  it('生保・損保の確度順に fixed が含まれない', () => {
    expect(CONFIDENCE_LIFE_ORDER).toEqual(['S', 'A', 'B', 'C', 'D']);
    expect(CONFIDENCE_LIFE_ORDER).toEqual(CONFIDENCE_NONLIFE_ORDER);
    expect(CONFIDENCE_LIFE_ORDER).not.toContain('first' as never);
    expect(CONFIDENCE_NONLIFE_ORDER).toEqual(['S', 'A', 'B', 'C', 'D']);
  });
  it('生保にも C・D があり、初見はない／旧初見は D に読み替え', () => {
    expect(CONFIDENCE_LIFE_ORDER).toContain('C');
    expect(CONFIDENCE_LIFE_ORDER).toContain('D');
    expect(Object.values(CONFIDENCE_LIFE_LABELS)).not.toContain('初見');
    expect(normalizeConfidence('初見', 'life')).toBe('D');
    expect(normalizeConfidence('D', 'life')).toBe('D');
    expect(CONFIDENCE_LIFE_LABELS.C).toBe('C');
    expect(normalizeConfidence('C', 'life')).toBe('C');
  });
  it('ラベルに「確定」がなく、集約ラベルは契約系', () => {
    expect(Object.values(CONFIDENCE_LIFE_LABELS)).not.toContain('確定');
    expect(Object.values(CONFIDENCE_NONLIFE_LABELS)).not.toContain('確定');
    expect(CONFIDENCE_AGG_LABELS).toEqual({
      fixed: '契約',
      fixed_s: '契約＋S',
      fixed_s_a: '契約＋S＋A',
    });
  });
});

const base = {
  id: 'c1', owner_id: 'u1', line: 'life', fiscal_year: 2025,
  established_date: '2025-06-10', first_year_commission: 1000000, premium: 0,
} as never;

describe('旧データ「確定」の読み替えと契約日ベース', () => {
  it('旧「確定」＋契約日あり → S ＋ 契約済み', () => {
    const c = normalizeContract({ ...(base as object), confidence: '確定' } as never);
    expect(c.confidenceCode).toBe('S');
    expect(c.contracted).toBe(true);
  });
  it('旧「確定」＋契約日なし → S ＋ 未契約', () => {
    const c = normalizeContract({ ...(base as object), confidence: '確定', established_date: null } as never);
    expect(c.confidenceCode).toBe('S');
    expect(c.contracted).toBe(false);
  });
  it('契約件数（S3）は契約日ありのみ', () => {
    const f: SalesPerfFilter = { line: 'both', fiscalYear: 2025, periodMode: 'full', confidenceScenario: 'fixed' };
    const masters = { users: [{ id: 'u1', name: 'x', groupId: 'g1', role: 'general' }], groups: [{ id: 'g1', name: 'g' }] } as never;
    const mk = (id: string, extra: object) =>
      normalizeContract({ ...(base as object), id, household_id: id, confidence: 'S', ...extra } as never);
    const cs = [
      mk('a', {}), // S＋契約日あり → 契約
      mk('b', { confidence: '確定' }), // 旧確定＋契約日あり → 契約
      mk('c', { confidence: '確定', established_date: null }), // 旧確定＋契約日なし → 未契約
      mk('d', { established_date: null }), // S＋契約日なし → 未契約
    ];
    expect(funnelMetrics(cs, f, masters, 'general', 'u1').contractCount).toBe(2);
  });
});
