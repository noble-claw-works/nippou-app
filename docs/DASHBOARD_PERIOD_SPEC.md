# ダッシュボード期間切替・ランク別・手数料メーター仕様（#305）

- 作成: 2026-12-21（doc_keeper）/ 対象 commit: 5e7c26d・85c71d3・2188ca4・c62fa63・1ca3f02、および未コミット作業ツリー（12月ダミー・2026年度化）
- 設計の親文書: `SALES_DASHBOARD_DESIGN.md`（本文書はその後の追加分。400 行超えを避けるため分離）
- 実装の正は `src/features/dashboard/`。値は**デモ用ダミー（乱数なし・決定的）**。基準日（今日）は `periodSplit.ts` の `DEMO_TODAY` = 2026-12-21 固定、データ年度は `DATA_FISCAL_YEAR`=2026

## 1. 期間切替（年間・四半期・月次）

| 期間 | 売上ペース/ランク別の粒度 | 手数料目標 |
|---|---|---|
| 年（annual） | 12か月（4月〜3月の年度順） | 年間目標そのまま |
| 四半期（quarterly） | 週別 | 年間 ÷ 4 |
| 月（monthly） | 日別 | 年間 ÷ 12 |

- 切替 UI は `components/sales/PeriodSwitcher`。個人・チーム・全社（`CompanyDashboardPage`、URL の `pt` / `period`、既定は月次）のどのタブにも付く。全社タブにも切替がある。
- 期間文字列は `'YYYY'` / `'YYYY-Qn'` / `'YYYY-MM'`。年度は 4 月始まり。ダミーデータは **FY2026（2026年4月〜2027年3月）の1年度分だけ**。他年度を選ぶと実績なし（目標ペースだけ表示）。
- 四半期・月次の年は 2026 年度基準（1〜3月 = 2027 年）。
- 按分は `periodSplit.ts` の `allocate`（最大剰余法）。日への重みは土日 0.2 倍＋正弦波の揺れ（`dayWeights`・決定的）、週は月曜始まり（`groupWeeks`）。日の合計＝週の合計＝月の値、12か月の合計＝年間値（端数ゼロ）。年間は既存の `getSalesPaceSeries` をそのまま返す。
- 確定は**前日まで**（`isFutureDay`: 今日以降の日は未確定）。今日=12/21 なので 12月の確定は 1〜20 日。12 月は確定と残りの見込みが同居する。

## 2. 売上 目標達成ペース（`SalesPaceChart`）

- 2 軸: **左軸＝累積確定売上（線・#1e3a8a）／右軸＝期間ごとの確定売上（棒・#7c3aed、数字 #6d28d9）**。目標ペース破線 #6b7280、遅れの面 #c2410c。色はすべて白地で 4.5:1 以上。
- 右軸の上限＝期間最大値 × `BAR_AXIS_HEADROOM`(2.8)。棒がグラフ下半分に収まり線と重ならない。
- 凡例・ツールチップ・最新点の語は粒度で変わる: 月次/週次/日次、最新月/最新週/最新日。
- 狭い画面は横軸の目盛を間引く（`pickTicks`: 日=5日おき（狭幅）/2日おき、週=2週おき（狭幅）/毎週。先頭・末尾・今日は必ず出す）。
- 状態バッジ: 先行=緑 #15803d／遅れ=橙 #b45309。確定がまだ無い期間は「この期間は確定した実績がまだありません（目標ペースのみ表示）」。
- 範囲は個人／チーム／全社（`SalesPaceScope`）。

## 3. 手数料 目標進捗メーター（`CommissionTargetCard`）

- 半円ゲージは対目標比（合計＝確定＋見込 ÷ 目標）。**ゲージの弧は 100% で頭打ち**（数字は 100% 超をそのまま表示）。
- KPI: 目標／確定（対目標・確定のみ）／見込（合計−確定）／合計（見込有）／残（未達=「目標まで残り」、超過=「目標超過 +」）。下段は確定・見込の積み上げ横棒と目標線。
- 期間別入力は `commissionPeriod.ts` の `getCommissionInput`。年間は `COMMISSION_DUMMY` そのまま。確定は `getConfirmedMonthly` の比（4〜12月）、見込（合計−確定）は 12〜3月に 40/30/20/10%（`FORECAST_SHARE`）で按分。月は `getCommissionMonthly` で 12 要素。目標は月=年÷12、四半期=年÷4。
- 期間ラベルは `COMMISSION_PERIOD_LABEL`（月次/四半期/年間）。四半期・月次のとき `period`（'YYYY-Qn'/'YYYY-MM'）で `getCommissionInput` が集計。データ年度（FY2026）以外の期間は確定・見込とも 0。

## 4. ランク別 売上（`RankSalesStackedBar`、`rankPeriod.ts`）

- 期間切替は売上ペースと同じ粒度（年=月／四半期=週／月=日）。系列は `getRankPeriodSeries`。
- 積み上げ順（下→上）: **C → B → A → S → 契約**。凡例・ツールチップは逆順（契約 → S → A → B → C）。
- 契約区分: **契約になった案件は「契約」へ入り、S〜C には入れない**（契約区分の名称・色は `CONTRACT` 1 か所）。確定月の「契約」は月次確定売上と同値。
- 配色（`RANKS` / `CONTRACT`。営業実績タブの `CONFIDENCE_COLORS` も同じ）:

| 区分 | 色 | 備考 |
|---|---|---|
| 契約 | #7c3aed | S の上に積む |
| S | #172554 | |
| A | #0e7490 | |
| B | #d97706 | |
| C | #a8607a | |
| D | #8a8a8a | 営業実績タブのみ（白地 3.45:1） |

- 見込みの月は塗りを薄く（`FORECAST_OPACITY`）、凡例にも薄い色見本。確定月数 `CONFIRMED_MONTH_COUNT`=9（4〜12月）、`isForecastMonthIndex(i)`=i≥9。
- 12 月（`CURRENT_MONTH_INDEX`=8）は 1〜20 日の確定ダミー＋残りの見込み。年間目標は `ANNUAL_TARGETS`（12月20日時点で個人 +3.8% 先行／チーム −1.9% 遅れ／全社 −6.4% 遅れになる値）。

### 4.1 グラフ／表（マトリックス）切替（rank_matrix_305）

- `RankSalesStackedBar` 右上に「グラフ｜表（マトリックス）」切替（既定=グラフ、`aria-pressed`）。表は `RankSalesMatrix.tsx`、行定義・表示ヘルパは `rankMatrixData.ts`。
- 数値はグラフと同じ `getRankPeriodSeries` の系列（合計がグラフと一致）。単位は万円（整数・桁区切り）。
- 行=契約・S・A・B・C・D の 6 行（D はデータが無いため常に 0）。列=年は月／四半期は週／月は日（`COL_UNIT`）。
- 合計: 右端に行合計、最下行に列合計、右下に総合計（ラベルは年度合計／期間合計／月合計 `TOTAL_LABEL`）。
- 見込みの列は見出しを淡色（`data-forecast="1"`）。先頭列（ランク）は `sticky left-0` で固定、横スクロールは表の枠内だけ。
- テスト: `rankSalesMatrix.test.tsx`（既定グラフ・切替／6 行・D=0／列数／合計一致／見込み淡色）。

## 5. 営業実績タブとダッシュボードの数字合わせ（`dashboardAlign.ts`）

- 出どころ＝`COMMISSION_DUMMY`（主上提供の値・正）。営業実績タブ S1 の KPI（年間予算・確定手数料・進捗率・差額・前年比）を、次の条件のときだけダッシュボードと同値にする。
  - 年度 2026（`DASHBOARD_FISCAL_YEAR`）／期間=通期／確度シナリオ=契約／商品ライン=両方／保険会社・種別・チャネル未指定
  - 範囲: general=個人、manager・admin 等は担当者未指定で、グループ指定ならチーム・なしなら全社
- 条件外（期間・シナリオ違い等）は従来の seed 集計。月次・ランク別積み上げ・前年比もダッシュボードの月次確定とランク別の形に手数料額を按分（ランク別は `strict=false`＝常に通期・全確度）。
- 確度ラベル・集計の変更は `SALES_PERF_DESIGN.md` §確度を参照。

## 6. 関連する小さな修正

- 「今日」は UTC でなく端末の日付（`utils/localDate.ts` の `localDateStr`）。日本時間 9:00 前に 1 日ずれる問題の解消（8b4e368）。
- タブ・期間切替時の縦スクロール跳びを防ぐため、`AchievementCardRow` は選択カードへ `scrollIntoView` を使わず、レーン自身の `scrollLeft`（`scrollTo({left})`）だけを動かす（未コミット・テスト `achievementCardRowScroll.test.tsx`）。
- 期限切れ・今日期限の ToDo 期限日は文字色 4.5:1 以上（`utils/todoDueDateClass.ts`、朱雀 r22a。テストは Tailwind v4 の実測色）。
- 営業実績ランキングの x 軸は整数目盛（端数目盛の四捨五入で重複・棒と目盛のずれを防ぐ、朱雀 r20a）。seed 目標の個人・チーム ID を本体 ID に写像して担当者別ランキングの棒を出す（ae7a5b1）。
- ダイアログは Esc で閉じる・コントラスト 4.5:1 以上（朱雀 3b64 指摘）。

## 7. テスト

`src/__tests__/salesPaceChart.test.tsx` / `salesPacePeriod.test.tsx` / `rankSalesMatrix.test.tsx` / `rankSalesChart.test.tsx` / `rankSalesPeriod.test.tsx` / `commissionTargetCard.test.tsx` / `achievementCardRowScroll.test.tsx` / `localDate.test.ts` / `todoDueDateContrast.test.ts`、`src/features/dashboard/__tests__/rankSalesChart.test.tsx`・`commissionNote.test.tsx`、`src/features/salesPerf/__tests__/dashboardAlign*.test.ts`（Align / AlignMonthly / AlignS2）・`confidenceColors.test.ts`・`confidenceNoFixed.test.ts`・`rankingAxisTicks.test.ts`。
