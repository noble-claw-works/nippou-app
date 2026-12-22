# テスト台帳（#305 nippou-app）

- 作成: 2026-12-04（doc_keeper）/ 対象: commit d2ad2e9（W7〜W10）
- 更新: 2026-12-04（doc_keeper）/ W10c〜W10e 追従（staging: bee6fae・6c1c34f・e9f9a9f・e8f7cc8）。項目の番号は振り直さず、追加・期待結果の変更のみ。変更で前回結果が古くなった項目は「未実施」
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
| UC-G-09-04 | 確度を未選択で保存 | general | 保存されず、不足が作成ボタン上の一覧（create-error-summary）に出る。確度欄へフォーカスが移る（X3 反映 2026-12-04） | 未実施 | — | W7 裁定 2026-12-04（確度必須）/ 指示書 W7。X3 朱雀指摘・e9f9a9f で期待結果を更新 |
| UC-G-09-05 | チャネル未選択で保存／チャネル「その他」で自由記述を空のまま保存 | general | 保存されず、不足（チャネル未選択・その他の自由記述空）が一覧に出る。その他は自由記述必須（X3 反映 2026-12-04） | 未実施 | — | W7 指示書 / 指示書 W7。X3・e9f9a9f で期待結果を更新 |
| UC-G-09-06 | 商談日を変更する（前段日付の確認） | general | 前段の日付（商談日）が商談日に追従する | 未実施 | — | W7 裁定 2026-12-04（前段日付=商談日）/ 指示書 W7 |
| UC-G-09-07 | 世帯・案件名などが未入力の状態で「作成する」を押す（全画面） | general | 「作成する」は薄い色でも押せる（aria-disabled）。押すと不足を全件並べ、最初の不足欄へフォーカスが移る。保存されない | 未実施 | — | X3 朱雀指摘 2026-12-04 / commit e9f9a9f（作成ボタン aria-disabled・不足全件） |
| UC-G-09-08 | 案件名欄に入力せずフォーカスを離れる（blur） | general | 案件名欄の下にインラインエラーは出ない（エラーは作成時のみ一覧表示） | 未実施 | — | X3 朱雀指摘 2026-12-04 / commit e9f9a9f |
| UC-G-11-01 | 提案商品フォームを開く | general | 入力順は「保険会社 → 商品名」。チャネル欄は表示されない | 未実施 | — | W7 裁定 2026-12-04（保険会社→商品名・チャネル削除）/ 指示書 W7 |
| UC-G-11-02 | 保険会社を選んで商品名の候補を見る | general | 候補は当該保険会社の保険商品マスタに絞られる。候補外の自由入力も保存できる | 未実施 | — | W7 裁定 2026-12-04（保険商品マスタ）/ 指示書 W7 |
| UC-G-11-03 | 提案商品の保存後、案件のチャネルを確認 | general | チャネルは案件側の値が使われる（提案商品に保持しない・既存 channelId は互換で読める） | 未実施 | — | W7 指示書 / 指示書 W7 |
| UC-G-11-04 | 成立（案件の stage=issued・status=won）の提案商品の削除を試みる | general | ゴミ箱ボタンが無効（disabled）で、理由（成立・契約発行済み）が title に出る。削除されない | 未実施 | — | W10e 朱雀指摘 2026-12-04 / commit e8f7cc8（`utils/productLock.ts`） |
| UC-G-11-05 | `reflection.resultPolicyId` を持つ提案商品の削除を試みる（成立前でも） | general | UC-G-11-04 と同様に削除不可。説明が出る | 未実施 | — | W10e 指示書 / commit e8f7cc8 |
| UC-G-11-06 | 削除不可でない提案商品を削除する | general | 削除前に「提案商品「{名}」を削除します。よろしいですか？」の確認が出る。キャンセルで残る | 未実施 | — | W10e 指示書 / commit e8f7cc8 |
| UC-A-08-01 | /admin「📦 保険商品」で保険商品を追加・名称変更・無効化 | admin | 追加・編集・無効化が反映され、リロード後も保持される（localStorage nippou.insuranceProducts.v1） | 未実施 | — | W7 指示書 / 指示書 W7 |
| UC-A-08-02 | 編集権限のないユーザーで /admin の保険商品タブを開く | general 等 | 編集ボタン・入力が無効（canEdit=false） | 未実施 | — | W7 指示書 / 指示書 W7 |
| UC-G-17-01 | 案件詳細の「活動を記録」を押す | general | 活動記録モーダルが開き、URL が `?record=new` になる。既存報告の編集は `?record=<reportId>` | 未実施 | — | W8 指示書（活動記録のモーダル化）/ 指示書 W8 |
| UC-G-17-02 | モーダルを閉じる・ブラウザ戻る／リロード | general | クエリに応じてモーダルの開閉が一致する（戻る・リロードで状態保持） | 未実施 | — | W8 指示書 / 指示書 W8 |
| UC-G-17-03 | モーダル内で過去報告の表示を確認 | general | 過去報告一覧（PastReportsList）は表示されない | 未実施 | — | W8 指示書 / 指示書 W8 |
| UC-G-17-04 | 従来ページ `/opportunities/:id/report` を直接開く | general | OpportunityReportPage が従来どおり表示・保存できる（残存） | 未実施 | — | W8 指示書 / 指示書 W8 |
| UC-G-17-05 | 活動モーダルで局面到達の確認ダイアログを出し、Esc を押す | general | 確認ダイアログだけが閉じ、下の活動モーダルは残る（入力中の内容も残る） | 未実施 | — | D-4 朱雀指摘 2026-12-04 / commit bee6fae（Modal 再描画修正）・テスト 6c1c34f・`src/__tests__/w10d_modalEscRerender.test.tsx` |
| UC-G-17-06 | 日報で案件の今のステージより先の局面をチェックする | general | 確認文言が「『{label}』は、案件の今のステージより先です。チェックすると、案件のステージが『{label}』まで進みます。よろしいですか？」で出る（用語は「ステージ」に統一）。【要確認】実装（src/pages/opportunityReport/helpers.ts）の引用符は「」で、裁定文の『』と不一致。主上の確認待ち | 未実施 | — | X2 朱雀指摘 2026-12-04 / commit bee6fae（milestoneCheckWarning）・テスト `src/__tests__/w10c_milestoneEsc.test.tsx` |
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
| UC-G-29-06 | 提案商品の契約者に世帯外の人（氏名あり）と世帯員の両方を指定した状態で、案件詳細の概要と商談一覧を見る | general | 契約者は世帯外の人を常に優先して表示する（世帯員の指定より優先） | 未実施 | — | R1 朱雀指摘 2026-12-04 / commit bee6fae（resolvePartyName 外部優先）・`src/__tests__/w10c_r1_externalPrecedence.test.ts` |
| UC-G-29-07 | 成立案件で提案商品が空の状態で、案件カードを見る | general | `sourceOpportunityId` / `reflectionSource.opportunityId` で紐づく契約から、契約者・被保険者・商品を表示する。世帯外は「{氏名}（世帯外・{関係}）」 | 未実施 | — | W10e 指示書 / commit e8f7cc8（opportunityPartySummaryWithPolicies） |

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
| TT-W10-03 | `isProductLocked`（`utils/productLock.ts`）の単体 | — | stage=issued・status=won・resultPolicyId あり の各ケースで true。それ以外は false | 未実施 | — | W10e / commit e8f7cc8・`src/__tests__/w10eProposalEmpty.test.tsx` |
| TT-W10-04 | `milestoneCheckWarning`（`pages/opportunityReport/helpers.ts`）の文言 | — | 先の局面チェック時の文言が UC-G-17-06 と一致する（ステージ統一） | 未実施 | — | X2 / commit bee6fae・e9f9a9f |
| TT-W10-05 | `validateDraftAll`（新規案件）と `joinDraftIssues` | — | 不足が全件返り、最初の不足欄の順序が一定。案件名の空白のみは不足扱い | 未実施 | — | X3 / commit bee6fae・e9f9a9f・`src/__tests__/w10c_validateAll.test.tsx` |

## CRUD（データ操作）

| 番号 | 内容 | ロール | 期待結果 | 状態 | 最終実施日 | 根拠 |
|---|---|---|---|---|---|---|
| CRUD-PRODUCT-01 | InsuranceProduct の Create（追加） | admin | 保険会社 id・名称・isActive=true・order が保存される | 未実施 | — | W7 指示書 / 指示書 W7 |
| CRUD-PRODUCT-02 | InsuranceProduct の Read（保険会社で絞込） | general | insurerId 一致の有効商品のみ候補に出る | 未実施 | — | W7 指示書 / 指示書 W7 |
| CRUD-PRODUCT-03 | InsuranceProduct の Update（名称変更・無効化） | admin | 無効化後は候補に出ないが既存の提案商品は変わらない | 未実施 | — | W7 指示書 / 指示書 W7 |
| CRUD-PRODUCT-04 | InsuranceProduct の Delete（削除／無効化の扱い） | admin | 仕様どおりに削除または無効化される（削除可否は要確認） | 未実施 | — | W7 指示書 / 指示書 W7 |
| CRUD-PROPOSAL-01 | ProposalProduct の External（契約者・被保険者）の Create/Update | general | 世帯外で external が保存、世帯員に戻すと external が消える | 未実施 | — | W10 指示書 / 指示書 W10 |
| CRUD-PROPOSAL-02 | ProposalProduct の Delete | general | 削除不可でない商品は確認後に削除され、External ごと消える（残留データなし）。成立・resultPolicyId ありの商品は削除されない（W10e） | 未実施 | — | W10 指示書 / 指示書 W10。W10e 反映 2026-12-04（commit e8f7cc8）で期待結果を更新 |
| CRUD-REPORT-01 | OpportunityActivityReport の startTime/endTime の Create/Update | general | 時刻が保存・更新される。時刻を空にして更新すると時刻フィールドが空になり、日報ブロックは動かない | 未実施 | — | W9 指示書 / 指示書 W9 |
| CRUD-REPORT-02 | 活動報告の Delete 時の日報ブロック | general | 関連する実績ブロックの扱いが既存仕様どおり | 未実施 | — | W9 指示書 / 指示書 W9（既存仕様の確認要） |

## 未決事項（2026-12-04 W10c〜W10e 追従時点）
- CRUD-PRODUCT-04（InsuranceProduct の削除）: 今回の4コミットは ProposalProduct のみ変更。未決のまま。
- CRUD-REPORT-02（承認済み日報の活動削除系）: 今回の対象外。未決のまま。
- TT-W10-02（世帯外 Policy 引き継ぎ reflectionPolicyFactory）: 今回の対象外。W10 専用 UI テスト未整備のまま。
- D-4 案A「承認後に追記」の印: 実装あり（BlockBar.tsx の appended-after-approval）。文書・台帳への反映は今回未対応（①外部仕様・別タスク）。
- X2 確認文言の引用符: 裁定文は『{label}』、実装は「{label}」。どちらに揃えるか主上・朱雀の確認待ち。

## 2026-12-21 追従（doc_keeper・5e7c26d まで）

自動テスト（vitest）の追加分。台帳番号は振り直さず、ファイル単位で記す。手動受入は朱雀の品質ゲート（r13〜r24a・c157・3b64）で実施済み。

| 種別 | ファイル | 確認内容 |
|---|---|---|
| TT | `personRelationDefault.test.tsx` | 世帯主ありは続柄空・必須、なしは世帯主、編集は保存値 |
| TT | `salesPaceChart.test.tsx` / `salesPacePeriod.test.tsx` | 達成ペース2軸・期間別（年=月/四半期=週/月=日）、合計が年間値と一致 |
| TT | `rankSalesChart.test.tsx` / `rankSalesPeriod.test.tsx` | ランク別の積み順・契約区分・期間切替 |
| TT | `commissionTargetCard.test.tsx` | メーター100%頭打ち・目標÷12/÷4・確定/見込 |
| TT | `salesPerf/__tests__/dashboardAlign*.test.ts` | 営業実績とダッシュボードの数字一致（通期・契約・条件外は従来集計） |
| TT | `confidenceColors.test.ts` / `confidenceNoFixed.test.ts` | 配色・確度に「確定」「初見」が無い・旧表記の読み替え |
| TT | `rankingAxisTicks.test.ts` | ランキング x 軸が整数目盛（朱雀 r20a） |
| TT | `localDate.test.ts` | 「今日」が端末日付（UTC ずれなし・r14b） |
| TT | `todoDueDateContrast.test.ts` | 期限日の文字色 4.5:1 以上（Tailwind v4 実測色・r22a/r24a） |
| TT | `achievementCardRowScroll.test.tsx` | タブ切替で縦スクロールが動かず横だけ動く（未コミット） |

未決: ペアMTGモード・一括変更（726835c・eebb347）の自動テストの有無は本追従で未確認。

## 2026-12-21 追従2（#305・未コミット分）

| 種別 | ファイル | 確認内容 |
|---|---|---|
| TT | `memberProgress.test.tsx` | メンバー/チーム進捗の達成率順・合計整合・遷移 |
| TT | `features/dashboard/__tests__/salesActivity.test.tsx` | 営業活動指標の定義（成約率・平均単価・ファネル単調減少） |
| TT | `householdMineFilter.test.tsx` | 担当絞込（検索時は全世帯） |
| TT | `householdMemberView.test.tsx` | 世帯員アコーディオンと編集 |
| TT | `stageAutoDetermine.test.tsx` | ステージ自動判定・失注にする/取消 |
| TT | `productDates305.test.tsx` | 商品別日付・MAX 判定・移行 |
| TT | `productTasksInTaskPanel.test.tsx` | 商品付帯タスク表示・件数一本化 |

未テスト: 案件カードの商品チップ。

## 2026-12-21 追従3（#305・rank_matrix_305／決定1331）

| 種別 | ファイル | 確認内容 |
|---|---|---|
| TT | `rankSalesMatrix.test.tsx` | ランク別 グラフ↔表切替・6 行（D=0）・列数（月/週/日）・合計=グラフ系列・見込み淡色 |
| TT | `decisions1331.test.tsx` | 契約者・被保険者の全員チップ（ほか表記なし）／BlockModal が StageSelector 不使用で自動判定表示 |
| 更新 | `productTasksInTaskPanel.test.tsx` | 商品見出し「名 n/m」既定閉・開いて表示 |
| 更新 | `w10bSuzakuR12.test.tsx` | 「ほか1件」→全員表示の期待に変更 |
| 削除 | `gateA6_revisionStageAndLpDate.test.tsx` の StageSelector 該当 it | StageSelector 廃止に伴う |
| 更新 | `productDates305.test.tsx` | マイワーク用ダミー案件 opp_mw1〜5（seed/opportunities-mywork.ts）追加に伴う件数・日付期待値の更新（4fa114c） |
