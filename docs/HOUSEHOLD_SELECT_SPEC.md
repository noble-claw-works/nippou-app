# 新規案件 ①世帯選択・世帯員詳細 仕様（2026-12-21）

対象: `src/pages/NewOpportunityPage/`。

## 1. 担当世帯の絞込（household_mine）

- `HouseholdPickPane`: 「**自分の担当のみ**」チェック（既定オン、props `mineFilter` 既定 true。false なら従来どおり全世帯）。
- 絞込条件: `customer.primaryUserId === currentUserId`（active 世帯のみ）。
- **検索語があるときは担当に関係なく全世帯から探す**（「検索中は全員の担当から探します」の注記を出す）。
- 担当 0 件の空状態: 「担当の世帯はありません。『自分の担当のみ』のチェックを外すと全世帯を表示します」。
- テスト: `householdMineFilter.test.tsx`。

## 2. 世帯員の詳細・アコーディオン（member_view）

- `HouseholdMembersBlock`: 世帯員行をボタン化し、クリックで**行の下に詳細を展開**（`aria-expanded` / `aria-controls=person-detail-<id>`、同時に 1 人だけ開く、再クリックで閉じる。右端 ChevronRight が 90° 回転）。行には氏名・続柄・👑（世帯主）・年齢。
- `PersonDetailPanel`（新設）: 氏名・かな・続柄・生年月日（年齢）・性別・年収・職業・喫煙・既往症・メモを読み取り表示。未入力は「未入力」。「編集」で `PersonEditModal`（編集モード）を開き、保存で `updatePerson(id,{…, nameConfirmed:true})`。
- テスト: `householdMemberView.test.tsx`。
