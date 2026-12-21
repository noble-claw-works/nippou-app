# 案件ステージ自動判定・商品別日付・タスク・カード表示 仕様（2026-12-21）

主上指示（#305）による案件まわりの変更。旧仕様の段定義は `STATUS_FLOW.md`・`DATA_MODEL_phase2-opportunity.md` を参照。

## 1. ステージ自動判定（stage_auto）

- **ステージは手動で変更しない**。案件詳細ヘッダーのステージ変更リンク（手動変更 UI）を削除。
- 日報・商談活動報告が `milestones` の日付を入れ、`computeOpportunityProgress` が日付から `opp.stage` を自動で書く（既存挙動）。
- `src/utils/currentStage.ts`（一覧・詳細・集計の共通入口）
  - `hasProgressRecord(opp)`: `stageHistory` に `source` 付きがある＝正規経路で進捗記録済み。
  - `currentStage(opp)`: 記録ありなら保存済み `opp.stage`、記録なし（seed 等）なら日付導出の `effectiveStage(opp)`（日付が保存 stage より優先）。
  - `isStageMismatch(opp)`: 保存 stage ≠ 自動判定か（監査用。データは書き換えない）。seed では 12 件中 2 件が不一致。
- **失注**だけは日付で決まらないため操作を残す: `LostStageAction.tsx`
  - 「失注にする」: 理由（`LostReason` 10 種）・詳細を入力し `changeOpportunityStage(id,"lost",…)`。失注日=`opp.milestones.lostDate`。
  - 「失注を取り消す」: `lostDate` を外し `stageFromMilestones` で日付から段を再導出して戻す（後続日付は消す）。
- **決定1331**: 日報 `BlockModal` の `StageSelector`（手動ステージ選択）は削除（`StageSelector.tsx` も削除）。モーダルは**自動判定されたステージの表示のみ**。手動で残る操作は失注（`LostStageAction`）だけ。
- テスト: `__tests__/stageAutoDetermine.test.tsx`。

## 2. 商品ごとの日付（product_dates）

- 契約予定日・契約日・成立日は**商品（`ProposalProduct.milestones`）が持つ**。対応キー: 契約予定日=`applicationDate`、契約日=`contractDate`、成立日=`establishedDate`。型の追加なし（`ContractMilestones` を共用）。
- **案件側は失注日（`lostDate`）のみ**。案件の 3 日付は廃止（旧データは読み込み時に商品へ移す）。`expectedCloseDate`（クローズ予定日。契約予定日とは別物）は従来どおり。
- `src/utils/productDates.ts`
  - `PRODUCT_DATE_FIELDS` / `productDate(pp,key)`（空文字は未設定）/ `productDateStage(pp)`（成立→契約→契約予定）。
  - `oppProductDate(opp,key)`: 案件代表日付（集計用）。契約予定日=最も遅い、契約日・成立日=最も早い（失注商品は除外）。商品に無ければ旧案件側を読む。
  - `moveOppContractDatesToProducts(opp)`: 案件側 3 日付を、失注でない全商品の**空欄へだけ**コピーして案件側から削除。移し先の商品が無ければ案件側に残す。変更なしは同一参照を返す。
- **ステージ判定**: `effectiveStage` は旧「最も遅れた商品律速（MIN）」を廃し、**最も進んだ商品（MAX）**で判定（案件自身の段も候補）。失注は `opp.stage==="lost"` を優先。
- **移行処理**（冪等）の差込口: `utils/migrations/opportunityStage.ts`（`migrateOpportunityStage`＝seed・永続化の読込）、`opportunitySlice.updateOpportunity`（更新後）、`opportunityProgress.computeOpportunityProgress`、seed バレル `data/seed/opportunities.ts`。
- **UI**
  - 商品フォーム（`ProposalProductFormFields`、編集モーダルで milestones を初期化）に 3 日付入力を追加。
  - 案件詳細「商品」タブは `ProductDatesSummary.tsx` で商品ごとの日付を表示。
  - `StageDatesPanel`: 契約系 3 行を削除、初回・LP・提案・改定＋**失注日（常時表示）**。
  - **反映方法（`ReflectionControl`）の UI を削除**。`opportunityReflection.ts` の既定は `new`（新規契約として追加）。既存データの `existing_change`／`none` は引き続き尊重。
- 影響テスト更新: gateA6 / tabSeed / b4（contractDate・effectiveStage・tabOf）/ stageB1。新規 `productDates305.test.tsx`。

## 3. タスク管理の商品付帯タスク（product_tasks）

- 案件詳細「タスク管理」に、案件タスクに加えて**商品付帯タスク**（`scope==="product"`、`productId` で商品に紐づく）を商品ごとにまとめて表示。
- `src/utils/oppTaskGroups.ts`: `opportunityScopeTasks`（案件タスク）／`productTaskGroups`（提案商品の並び順。商品が消えた孤児は「商品付帯タスク」にまとめ末尾）／`visibleOpportunityTasks`（全件）。
- **件数の一本化**: タブ・見出しの件数は `visibleOpportunityTasks` を基準にし、表示と一致させる。
- **決定1331**: 商品の見出しは「商品名 n/m」（n=完了、m=全件）の折りたたみで**既定は閉**（`TasksTab` の ProductGroup）。開閉は見出しクリック。
- `TaskRow` のチェックに `aria-label="<題名>を完了にする"`。テスト `productTasksInTaskPanel.test.tsx`。

## 4. 案件カードの商品表示（card_products）

- `pages/opportunities/OpportunityCard.tsx`: 「商品:」を従来の 1 件＋省略から、`party.productNames` **全件のチップ**表示へ（折り返し、2 列分、0 件は「—」）。
- **決定1331**: 契約者・被保険者も**全員をチップ表示**（「ほかN件」表記なし。要約は重複を除いて全員、`opportunityContractor.ts` の `PeopleChips`/contractorNames/insuredNames）。テスト `decisions1331.test.tsx`。
