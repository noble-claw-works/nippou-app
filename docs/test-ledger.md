# テスト台帳（#305 nippou-app）

- 作成: 2026-12-04（doc_keeper）/ 対象: commit d2ad2e9（W7〜W10）
- 採番: `UC-`（ユースケース・受入）/ `TT-`（技術テスト・単体/結合）/ `CRUD-`（データ作成・参照・更新・削除）
- 状態: 未実施 / 合格 / 不合格 / 保留。実施者は実施時に更新する（本台帳作成時点は全件「未実施」）
- 根拠欄: 裁定日時（W9 2026-12-04 14:33 / W10 2026-12-04 14:38）と指示書パス（`projects/305_HRL_DEMO_nippou-app/docs/shijisho/20261204_W*/`）

指示書: W7=`20261204_W7/W7_opportunity-create-and-product-master.md` / W8=`20261204_W8/W8_activity-record-modal.md` / W9=`20261204_W9/W9_activity-time-field.md` / W10=`20261204_W10/W10_external-contractor.md`

## UC（受入・ユースケース）

| 番号 | 内容 | ロール | 期待結果 | 状態 | 最終実施日 | 根拠 |
|---|---|---|---|---|---|---|
| UC-G-09-01 | 新規案件で案件名を空のまま、世帯とカテゴリを選ぶ | general | 案件名が「{世帯名} {カテゴリ}見直し」で自動入力される（カテゴリなしは「{世帯名} 保険見直し」） | 未実施 | — | W7 裁定 2026-12-04（W7 指示書・主上裁定）/ 指示書 W7 |
| UC-G-09-02 | 自動入力された案件名を手で書き換えた後、カテゴリを変える | general | 手入力後は自動で上書きされない（titleTouched） | 未実施 | — | W7 指示書 / 指示書 W7 |
| UC-G-09-03 | 対象者「全員を選ぶ」→「全員を外す」 | general | 世帯員全員が対象者になる。外すと全員解除 | 未実施 | — | W7 指示書 / 指示書 W7 |
| UC-G-09-04 | 確度を未選択で保存 | general | 「確度を選んでください」で保存不可 | 未実施 | — | W7 裁定 2026-12-04（確度必須）/ 指示書 W7 |
| UC-G-09-05 | チャネル未選択で保存／チャネル「その他」で自由記述を空のまま保存 | general | 「チャネルを選んでください」で保存不可。その他は自由記述必須 | 未実施 | — | W7 指示書 / 指示書 W7 |
| UC-G-09-06 | 商談日を変更する（前段日付の確認） | general | 前段の日付（商談日）が商談日に追従する | 未実施 | — | W7 裁定 2026-12-04（前段日付=商談日）/ 指示書 W7 |
| UC-G-11-01 | 提案商品フォームを開く | general | 入力順は「保険会社 → 商品名」。チャネル欄は表示されない | 未実施 | — | W7 裁定 2026-12-04（保険会社→商品名・チャネル削除）/ 指示書 W7 |
| UC-G-11-02 | 保険会社を選んで商品名の候補を見る | general | 候補は当該保険会社の保険商品マスタに絞られる。候補外の自由入力も保存できる | 未実施 | — | W7 裁定 2026-12-04（保険商品マスタ）/ 指示書 W7 |
| UC-G-11-03 | 提案商品の保存後、案件のチャネルを確認 | general | チャネルは案件側の値が使われる（提案商品に保持しない・既存 channelId は互換で読める） | 未実施 | — | W7 指示書 / 指示書 W7 |
| UC-A-08-01 | /admin「📦 保険商品」で保険商品を追加・名称変更・無効化 | admin | 追加・編集・無効化が反映され、リロード後も保持される（localStorage nippou.insuranceProducts.v1） | 未実施 | — | W7 指示書 / 指示書 W7 |
| UC-A-08-02 | 編集権限のないユーザーで /admin の保険商品タブを開く | general 等 | 編集ボタン・入力が無効（canEdit=false） | 未実施 | — | W7 指示書 / 指示書 W7 |
| UC-G-17-01 | 案件詳細の「活動を記録」を押す | general | 活動記録モーダルが開き、URL が `?record=new` になる。既存報告の編集は `?record=<reportId>` | 未実施 | — | W8 指示書（活動記録のモーダル化）/ 指示書 W8 |
| UC-G-17-02 | モーダルを閉じる・ブラウザ戻る／リロード | general | クエリに応じてモーダルの開閉が一致する（戻る・リロードで状態保持） | 未実施 | — | W8 指示書 / 指示書 W8 |
| UC-G-17-03 | モーダル内で過去報告の表示を確認 | general | 過去報告一覧（PastReportsList）は表示されない | 未実施 | — | W8 指示書 / 指示書 W8 |
| UC-G-17-04 | 従来ページ `/opportunities/:id/report` を直接開く | general | OpportunityReportPage が従来どおり表示・保存できる（残存） | 未実施 | — | W8 指示書 / 指示書 W8 |
| UC-G-30-01 | 活動の開始・終了（HH:mm）を入力して保存 | general | 日報の実績ブロックが指定時刻で作成される（timeUnspecified=false） | 未実施 | — | W9 裁定 2026-12-04 14:33（案B）/ 指示書 W9 |
| UC-G-30-02 | 開始のみ 10:00 を入力 | general | 終了は 10:30 として扱われる | 未実施 | — | W9 指示書 / 指示書 W9 |
| UC-G-30-03 | 終了を開始以下（例: 開始 10:00・終了 09:50）で保存 | general | 「終了は開始より後にしてください」で保存不可 | 未実施 | — | W9 指示書 / 指示書 W9 |
| UC-G-30-04 | 時刻なしで保存（実績列にブロックがある日） | general | 実績列の既存ブロックの最も遅い終了の直後 30 分に配置（timeUnspecified=true） | 未実施 | — | W9 指示書 / 指示書 W9 |
| UC-G-30-05 | 時刻なしで保存（実績ブロックが無い日） | general | 09:00–09:30 に配置 | 未実施 | — | W9 指示書 / 指示書 W9 |
| UC-G-30-06 | 時刻なし配置が 24:00 を超える日 | general | 23:30–24:00 に丸めて配置 | 未実施 | — | W9 指示書 / 指示書 W9 |
| UC-G-30-07 | 既存の活動を書き直し、時刻を空にする | general | 既存の日報ブロックの時刻は動かない | 未実施 | — | W9 指示書 / 指示書 W9 |
| UC-G-29-01 | 提案商品の契約者を「世帯外」にして氏名を空のまま保存 | general | 「契約者の氏名を入れてください」で保存不可。被保険者も同様に「被保険者の氏名を入れてください」 | 未実施 | — | W10 裁定 2026-12-04 14:38（案A）/ 指示書 W10 |
| UC-G-29-02 | 世帯外の氏名・関係を入力して表示を確認 | general | 「{氏名}（世帯外）」「{氏名}（世帯外・{関係}）」で表示。関係は空でも可 | 未実施 | — | W10 指示書 / 指示書 W10 |
| UC-G-29-03 | 世帯外の人を入力後、世帯員一覧を確認 | general | 世帯員（Person）として登録されない | 未実施 | — | W10 指示書 / 指示書 W10 |
| UC-G-29-04 | 世帯外の契約者がいる提案を契約発行する | general | Policy に contractorExternal（世帯外）が引き継がれ、契約一覧で同じ表示になる | 未実施 | — | W10 指示書 / 指示書 W10 |
| UC-G-29-05 | 世帯外から世帯員に戻す | general | 世帯員を指定し、External は消える | 未実施 | — | W10 指示書 / 指示書 W10 |

## TT（技術テスト・単体/結合）

| 番号 | 内容 | ロール | 期待結果 | 状態 | 最終実施日 | 根拠 |
|---|---|---|---|---|---|---|
| TT-W7-01 | `autoTitle()`（`newOpportunityDraft.ts`）の単体 | — | カテゴリ 0/1/複数（「・」区切り）の各ケースで期待文字列 | 未実施 | — | W7 指示書 / 指示書 W7・`src/__tests__/w7OpportunityCreate.test.ts` |
| TT-W7-02 | `mergeInsuranceProducts`（`insurerMatch.ts`）の冪等性 | — | 2 回適用しても件数・id が変わらない | 未実施 | — | W7 指示書 / 指示書 W7 |
| TT-W7-03 | 保険商品スライスの localStorage 読み書き（nippou.insuranceProducts.v1） | — | 保存→再読込で同一内容。壊れた JSON は初期値に戻る | 未実施 | — | W7 指示書 / 指示書 W7 |
| TT-W8-01 | `?record=` クエリの解析と開閉（OpportunityReportModal） | — | new／reportId／なし の 3 状態を正しく扱う | 未実施 | — | W8 指示書 / 指示書 W8・`src/__tests__/w8_activityRecordModal.test.tsx` |
| TT-W9-01 | `resolveActivityTimes` / `validateActivityTimes` の単体 | — | 開始のみ→+30、終了≦開始でエラー文言 `ACTIVITY_TIME_RANGE_ERROR` | 未実施 | — | W9 指示書 / 指示書 W9・`src/__tests__/w9_activityTimeField.test.tsx` |
| TT-W9-02 | `nextFreeSlot` の単体 | — | 最遅終了+30／ブロックなし 09:00／24:00 超の丸め（23:30–24:00） | 未実施 | — | W9 指示書 / 指示書 W9・`src/__tests__/w9_activityTimeField.test.tsx` |
| TT-W10-01 | `proposalPartyName.ts` の表示関数（externalPartyLabel / resolvePartyName 他） | — | 世帯外のラベル 2 形式・世帯員の氏名・未入力時の扱い | 未実施 | — | W10 指示書 / 指示書 W10・`src/utils/proposalPartyName.test.ts` |
| TT-W10-02 | 世帯外 Policy 引き継ぎ（reflectionPolicyFactory） | — | External が Policy に複製され、Person は増えない | 未実施 | — | W10 指示書 / 指示書 W10（W10 専用 UI テストは未整備） |

## CRUD（データ操作）

| 番号 | 内容 | ロール | 期待結果 | 状態 | 最終実施日 | 根拠 |
|---|---|---|---|---|---|---|
| CRUD-PRODUCT-01 | InsuranceProduct の Create（追加） | admin | 保険会社 id・名称・isActive=true・order が保存される | 未実施 | — | W7 指示書 / 指示書 W7 |
| CRUD-PRODUCT-02 | InsuranceProduct の Read（保険会社で絞込） | general | insurerId 一致の有効商品のみ候補に出る | 未実施 | — | W7 指示書 / 指示書 W7 |
| CRUD-PRODUCT-03 | InsuranceProduct の Update（名称変更・無効化） | admin | 無効化後は候補に出ないが既存の提案商品は変わらない | 未実施 | — | W7 指示書 / 指示書 W7 |
| CRUD-PRODUCT-04 | InsuranceProduct の Delete（削除／無効化の扱い） | admin | 仕様どおりに削除または無効化される（削除可否は要確認） | 未実施 | — | W7 指示書 / 指示書 W7 |
| CRUD-PROPOSAL-01 | ProposalProduct の External（契約者・被保険者）の Create/Update | general | 世帯外で external が保存、世帯員に戻すと external が消える | 未実施 | — | W10 指示書 / 指示書 W10 |
| CRUD-PROPOSAL-02 | ProposalProduct の Delete | general | External ごと削除される（残留データなし） | 未実施 | — | W10 指示書 / 指示書 W10 |
| CRUD-REPORT-01 | OpportunityActivityReport の startTime/endTime の Create/Update | general | 時刻が保存・更新される。時刻を空にして更新すると時刻フィールドが空になり、日報ブロックは動かない | 未実施 | — | W9 指示書 / 指示書 W9 |
| CRUD-REPORT-02 | 活動報告の Delete 時の日報ブロック | general | 関連する実績ブロックの扱いが既存仕様どおり | 未実施 | — | W9 指示書 / 指示書 W9（既存仕様の確認要） |
