// localDateStr: UTC ではなく端末ローカル日付を返すこと（朱雀 r14b D-1）
import { describe, it, expect, afterEach, vi } from 'vitest';
import { localDateStr } from '../utils/localDate';

describe('localDateStr', () => {
  afterEach(() => vi.useRealTimers());

  it('JST 05:30 は UTC では前日だが、ローカル日付 2026-12-21 を返す', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-21T05:30:00+09:00'));
    expect(new Date().toISOString().slice(0, 10)).toBe('2026-12-20'); // 旧実装の誤り
    expect(localDateStr()).toBe('2026-12-21');
  });

  it('引数の Date を yyyy-MM-dd にする', () => {
    expect(localDateStr(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
  });
});
