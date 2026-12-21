// PersonDetailPanel.tsx — 世帯員の登録内容の読み取り表示（①ペインの行の下に展開）
// 「編集」で PersonEditModal（編集モード）を開く。未入力は「未入力」と出す。

import { Pencil } from 'lucide-react';
import type { Person } from '../../types';
import { GENDER_LABELS, RELATION_LABELS, calcAge } from '../HouseholdDetailPage/helpers';

const EMPTY = '未入力';

function rows(p: Person): Array<[string, string]> {
  const age = p.birthDate ? calcAge(p.birthDate) : '';
  return [
    ['氏名', p.name || EMPTY],
    ['かな', p.kana || EMPTY],
    ['続柄', p.relation ? RELATION_LABELS[p.relation] : EMPTY],
    ['生年月日', p.birthDate ? `${p.birthDate}${age ? `（${age}）` : ''}` : EMPTY],
    ['性別', p.gender ? GENDER_LABELS[p.gender] : EMPTY],
    ['年収', p.annualIncome != null ? `${p.annualIncome.toLocaleString()}万円` : EMPTY],
    ['職業', p.occupation || EMPTY],
    ['喫煙', p.smoker ? '喫煙あり' : '喫煙なし'],
    ['既往症', p.healthNotes || EMPTY],
    ['メモ', p.memo || EMPTY],
  ];
}

interface Props {
  person: Person;
  id: string;
  onEdit: () => void;
}

export function PersonDetailPanel({ person, id, onEdit }: Props) {
  return (
    <div id={id} className="px-3 py-2 bg-blue-50/50 border-t border-gray-100" data-testid="person-detail">
      <dl className="grid grid-cols-[5rem_1fr] gap-x-2 gap-y-1 text-xs">
        {rows(person).map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-gray-600">{label}</dt>
            <dd className={`break-words min-w-0 ${value === EMPTY ? 'text-gray-600' : 'text-gray-900'}`}>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-2 flex justify-end">
        <button
          type="button"
          onClick={onEdit}
          className="flex items-center gap-1 px-2.5 py-1 text-xs text-blue-700 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Pencil className="w-3 h-3" />
          編集
        </button>
      </div>
    </div>
  );
}
