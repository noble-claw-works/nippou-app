import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC = join(__dirname, '..');
const SCOPE_DIRS = [
  'components/sales', 'components/dashboard', 'features/dashboard',
  'features/myWork', 'features/salesPerf',
];
const SCOPE_FILES = [
  'pages/DashboardPage.tsx', 'pages/DashboardWithPerfPage.tsx',
  'pages/CompanyDashboardPage.tsx', 'pages/SalesDashboardPage.tsx',
];

/** 意図的な例外: 'ファイル相対パス:クラス' → 理由 */
const ALLOW: Record<string, string> = {};

const FORBIDDEN = new RegExp(
  '(?<![\\w-])text-(?:(?:gray|slate|orange|amber|yellow|green|emerald|lime|sky|cyan)-(?:300|400)|(?:orange|amber|yellow|red|green|emerald|lime|sky|cyan|blue)-(?:500|600)|gray-500|slate-500)(?![\\w-])',
  'g',
);
// red-600 / blue-600 は白地で 4.5 を満たすため許容
const OK_ON_WHITE = new Set(['text-red-600', 'text-blue-600']);

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    if (name === '__tests__') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(name) && !/\.test\./.test(name)) out.push(p);
  }
}

describe('ダッシュボード系の淡色文字クラス禁止', () => {
  it('白地で 4.5:1 未満になる text-* を使っていない', () => {
    const files: string[] = [];
    SCOPE_DIRS.forEach((d) => walk(join(SRC, d), files));
    SCOPE_FILES.forEach((f) => files.push(join(SRC, f)));
    const hits: string[] = [];
    for (const f of files) {
      const rel = relative(SRC, f);
      const text = readFileSync(f, 'utf8');
      for (const m of text.matchAll(FORBIDDEN)) {
        if (OK_ON_WHITE.has(m[0])) continue;
        if (ALLOW[rel + ':' + m[0]]) continue;
        hits.push(rel + ' ' + m[0]);
      }
    }
    expect(hits).toEqual([]);
  });
});
