// useNewOpportunityDraft.ts — 新規案件作成（3ペイン）の入力下書き state
// ② 案件ペインと ③ 提案商品ペインが同じ下書きを読み書きする。11/08 指示書 design.md §5。

import { useCallback, useMemo, useState } from 'react';
import { makeInitialDraft, resetDraftKeepingTitle, isDraftDirty, type OpportunityDraft } from './newOpportunityDraft';

export function useNewOpportunityDraft(defaultOwnerId: string) {
  const [draft, setDraft] = useState<OpportunityDraft>(() => makeInitialDraft(defaultOwnerId));
  const [error, setError] = useState('');

  const update = useCallback((patch: Partial<OpportunityDraft>) => {
    // N-1: 値が変わらない patch（選択済みステージの再クリック等）では下書きを作り直さない＝無用な再描画をしない
    setDraft(prev => {
      const changed = (Object.keys(patch) as (keyof OpportunityDraft)[]).some(k => !Object.is(prev[k], patch[k]));
      return changed ? { ...prev, ...patch } : prev;
    });
    setError('');
  }, []);

  /** 全項目を初期値（担当者=既定担当）に戻す。提案商品も 0 件になる */
  const reset = useCallback(() => {
    // W10b: 手入力した案件名は世帯切替でも消さない
    setDraft(prev => resetDraftKeepingTitle(prev, defaultOwnerId));
    setError('');
  }, [defaultOwnerId]);

  const isDirty = useMemo(() => isDraftDirty(draft), [draft]);

  return { draft, setDraft, update, reset, isDirty, error, setError };
}
