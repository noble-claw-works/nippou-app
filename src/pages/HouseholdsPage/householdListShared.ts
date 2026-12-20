// householdListShared.ts — 世帯一覧（テーブル/カード）共通の型・定数
import type { Customer, User } from '../../types';

export const TYPE_LABELS: Record<string, string> = {
  individual: '個人',
  corporate: '法人',
  prospect: '見込み',
};

export type SortKey = 'name_asc' | 'name_desc' | 'lastContact_desc' | 'created_desc';

/** テーブル/カード共通の props（権限判定は親で算出し、UI層のガードとして渡す） */
export interface HouseholdListViewProps {
  sorted: Customer[];
  users: User[];
  personCountByHousehold: Map<string, number>;
  contractCountByHousehold: Map<string, number>;
  /** 削除可否（canDeleteCustomer の結果を顧客IDごとに返す） */
  canDeleteHousehold: (customerId: string) => boolean;
  /** currentRole が定義されているか（削除ボタン表示条件） */
  showDelete: boolean;
  canEdit: boolean;
  canDeactivate: boolean;
  onOpen: (customerId: string) => void;
  onEdit: (customerId: string) => void;
  onDeactivate: (customerId: string) => void;
  onDelete: (customerId: string) => void;
}
