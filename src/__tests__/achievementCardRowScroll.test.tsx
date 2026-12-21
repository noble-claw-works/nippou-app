import { describe, it, expect, vi, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { AchievementCardRow } from '../components/sales/AchievementCardRow';

// ダッシュボードのタブ/期間切替で画面が縦に跳ぶ不具合の回帰テスト。
// 当期カードへの自動スクロールは、縦方向の祖先を動かす scrollIntoView ではなく
// レーン自身の横スクロールだけで行う。
describe('AchievementCardRow 当期オートスクロール', () => {
  afterEach(() => vi.restoreAllMocks());

  it('scrollIntoView を呼ばず、レーン自身を横方向に scrollTo する', () => {
    const intoView = vi.fn();
    const scrollTo = vi.fn();
    Element.prototype.scrollIntoView = intoView;
    HTMLElement.prototype.scrollTo = scrollTo as unknown as typeof HTMLElement.prototype.scrollTo;

    const { container } = render(
      <AchievementCardRow
        policies={[]}
        ownerIds={[]}
        salesTargets={[]}
        targetOwnerId="u1"
        targetScope="individual"
        year={new Date().getFullYear()}
        periodType="monthly"
        selectedPeriod=""
        onSelectPeriod={() => {}}
      />,
    );

    expect(intoView).not.toHaveBeenCalled();
    const row = container.firstElementChild as HTMLElement;
    if (row.querySelector('[data-current="true"]')) {
      expect(scrollTo).toHaveBeenCalledTimes(1);
      const arg = scrollTo.mock.calls[0][0] as ScrollToOptions;
      expect(arg.top).toBeUndefined();
      expect(typeof arg.left).toBe('number');
    }
  });
});
