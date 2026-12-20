// S3: 375px でタブバーが画面外へはみ出さず、タブバー内だけで横スクロールすること
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RenewalDetailHeader } from '../pages/RenewalDetailPage/RenewalDetailHeader';
import { TAB_ITEMS } from '../pages/RenewalDetailPage/renewalTabs';
import type { RenewalCase } from '../types';

const rc = {
  id: 'rc-s3',
  contractorName: 'テスト',
  householdId: 'h1',
  status: 'active',
  insurer: 'X',
  productType: 'auto',
  maturityDate: '2027-01-30',
} as unknown as RenewalCase;

describe('RenewalDetailHeader タブバー', () => {
  it('nav は overflow-x-auto、各タブは折り返さず縮まない', () => {
    render(
      <MemoryRouter>
        <RenewalDetailHeader
          rc={rc}
          ownerUser={undefined}
          tab={TAB_ITEMS[0].key}
          onTabChange={() => {}}
          onBack={() => {}}
          onStatusChange={() => {}}
          goPrev={() => {}}
          goNext={() => {}}
          hasPrev={false}
          hasNext={false}
          currentIndex={-1}
          total={0}
          daysToMaturity={null}
          daysFcToMaturity={null}
          daysProcToMaturity={null}
        />
      </MemoryRouter>,
    );
    const nav = screen.getByTestId('renewal-tab-bar');
    expect(nav.className).toContain('overflow-x-auto');
    expect(nav.className).toContain('min-w-0');
    const buttons = nav.querySelectorAll('button');
    expect(buttons.length).toBe(TAB_ITEMS.length);
    buttons.forEach((b) => {
      expect(b.className).toContain('whitespace-nowrap');
      expect(b.className).toContain('shrink-0');
    });
  });
});
