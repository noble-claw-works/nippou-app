## 保険営業ドメイン Phase 2: 商談案件管理

**コミット**: `97cabc9 feat(opportunity): Phase 2 — 商談案件 (Opportunity) 管理 + 日報内ステージ進捗更新 UX`

保険営業の「商談案件」（Opportunity）を Household 単位で管理し、アプローチから証券発行まで 9 ステージのパイプラインを提供する。Today ページのタイムブロックと連動させ、訪問記録を起点にステージを即時更新できる UX を実現した。

### Opportunity 型

```typescript
interface Opportunity {
  id: string;
  householdId: string;              // 対象世帯（Household.id）— 必須
  ownerId: string;                  // 担当者 userId
  title: string;                    // 案件名（例: 「田中家 生命保険 見直し」）
  targetPersonIds: string[];        // 提案対象世帯員 (Person.id[])
  stage: OpportunityStage;          // 9 ステージ（下記参照）
  status: OpportunityStatus;        // 'open' | 'won' | 'partial_won' | 'lost' | 'on_hold'
  productCategories: ProductCategory[];  // 10 カテゴリ
  proposalProducts: ProposalProduct[];   // 提案商品一覧
  totalMonthlyPremium?: number;     // 合計月払額（proposalProducts から自動計算）
  expectedCloseDate?: string;       // 見込みクローズ日 (YYYY-MM-DD)
  actualCloseDate?: string;         // 実際のクローズ日（won/lost 時に自動セット）
  lostReason?: LostReason;          // 失注理由（stage: 'lost' 時に使用）
  lostReasonDetail?: string;        // 失注理由の詳細メモ
  nextAction?: string;              // 次のアクション
  nextActionDate?: string;          // 次アクション期日 (YYYY-MM-DD)
  needsAnalysisDone: boolean;       // ニーズ分析完了フラグ
  illustrationProvided: boolean;    // 設計書提示フラグ
  stageHistory: OpportunityStageHistory[];  // ステージ変更履歴（自動追記）
  tags: string[];                   // タグ
  memo: string;                     // メモ
  createdAt: string;                // ISO 8601
  updatedAt: string;                // ISO 8601
}
```

**Household との関係**: Opportunity は必ず `householdId` で Household に紐付く。Household が削除された場合、関連する Opportunity は孤立する（現フェーズでは世帯削除時に Opportunity の整合性保証はしない）。

---

### OpportunityStage — 9 ステージ

| 値 | ラベル | 絵文字 | 色 | 説明 |
|---|---|---|---|---|
| `approach` | アプローチ | 🌱 | gray | 関係構築・初接触 |
| `fact_finding` | ヒアリング | 🔍 | blue | 家族構成・既契約棚卸 |
| `needs_analysis` | ニーズ分析 | 📊 | indigo | 必要保障額・ニーズの明確化 |
| `proposal` | 設計書提示 | 📄 | purple | 試算・設計書の提出 |
| `negotiation` | 検討中 | 💬 | yellow | 顧客質問対応・比較検討段階 |
| `application` | 申込書記入 | ✍️ | orange | 申込意向確認・書類記入 |
| `underwriting` | 査定中 | 🏥 | pink | 引受審査・健康告知審査 |
| `issued` | 証券発行 | 🎉 | green | 成約・証券発行完了（終端）|
| `lost` | 失注 | ❌ | red | 不成立（終端）|

**ターミナルステージ**: `issued` と `lost` は終端ステージ。これらに遷移すると `status` が自動更新される（詳細は `changeOpportunityStage` 挙動参照）。

---

### OpportunityStatus — 5 種ステータス

| 値 | 意味 | 自動遷移条件 |
|---|---|---|
| `open` | 進行中（初期値） | — |
| `won` | 受注（全商品成約） | `stage → 'issued'` |
| `partial_won` | 一部成約 | 手動更新のみ |
| `lost` | 失注 | `stage → 'lost'` |
| `on_hold` | 保留 | 手動更新のみ |

---

### OpportunityStageHistory 型

```typescript
interface OpportunityStageHistory {
  stage: OpportunityStage;       // 遷移後のステージ
  changedAt: string;             // ISO 8601
  changedByUserId: string;       // 操作者 userId
  note?: string;                 // 変更メモ（任意）
}
```

案件作成時に初期ステージのエントリが自動追記される。`changeOpportunityStage()` を呼ぶたびに新エントリが `stageHistory` 末尾に追記される。

---

### ProposalProduct 型

```typescript
interface ProposalProduct {
  id: string;
  productCategory: ProductCategory;   // 10 カテゴリ
  productName: string;                // 商品名（例: 「収入保障保険」）
  insurer: string;                    // 保険会社名
  insuredPersonId: string;            // 被保険者 Person.id
  monthlyPremium: number;             // 月払額（円）
  faceAmount?: number;                // 保険金額（円、任意）
  memo: string;                       // メモ
}
```

---

### LostReason — 10 種

| 値 | ラベル |
|---|---|
| `price` | 保険料が高い |
| `competitor` | 他社に決まった |
| `family_oppose` | 家族の反対 |
| `health_decline` | 健康上の理由で加入不可 |
| `no_need` | 必要性を感じない |
| `timing` | タイミングが合わない |
| `budget` | 予算不足 |
| `undecided` | 検討を保留 |
| `lost_contact` | 連絡が取れなくなった |
| `other` | その他 |

---

### ProductCategory — 10 種

| 値 | ラベル |
|---|---|
| `life` | 生命保険 |
| `medical` | 医療保険 |
| `cancer` | がん保険 |
| `income` | 就業不能保険 |
| `nursing` | 介護保険 |
| `savings` | 学資・貯蓄 |
| `auto` | 自動車保険 |
| `fire` | 火災保険 |
| `liability` | 賠償責任保険 |
| `other` | その他 |

---

### TimeBlock / Todo / Compliment への opportunityId 追加

Phase 2 で以下の型に `opportunityId?: string` フィールドを追加した（いずれも任意フィールド）:

```typescript
interface TimeBlock {
  // ... 既存フィールド
  opportunityId?: string;  // 紐付け案件 (Phase 2 追加)
}

interface Todo {
  // ... 既存フィールド
  opportunityId?: string;  // 紐付け案件 (Phase 2 追加)
}

interface Compliment {
  // ... 既存フィールド
  opportunityId?: string;  // 紐付け案件 (Phase 2 追加)
}
```

**用途**: TimeBlock の `opportunityId` を設定すると、OpportunityDetailPage の「活動履歴」タブでそのブロックが一覧表示される。BlockModal から商談案件を選択した際にセットされる。

---

### Store Actions: Opportunity 操作

| アクション | 説明 |
|---|---|
| `addOpportunity(partial)` | 案件追加。`id` / `stageHistory` (初期エントリ自動追記) / `createdAt` / `updatedAt` / `totalMonthlyPremium` は自動付与 |
| `updateOpportunity(id, patch)` | 案件部分更新（`updatedAt` 自動更新）。提案商品変更時は `totalMonthlyPremium` の再計算も別途 `patch` に含める |
| `deleteOpportunity(id)` | 案件削除 |
| `changeOpportunityStage(id, newStage, note?, userId?)` | ステージ変更（下記詳述） |
| `getOpportunitiesByHousehold(householdId, options?)` | 世帯 ID で案件一覧取得。`options.openOnly=true` で `status === 'open'` のみに絞り込み |
| `getOpportunityById(id)` | ID で案件取得 |

#### `changeOpportunityStage` の挙動

```
changeOpportunityStage(id, newStage, note?, userId?)
```

1. `stageHistory` に `{ stage: newStage, changedAt: now, changedByUserId, note }` を自動追記
2. **`issued` 遷移時**: `status` を `'won'` に自動更新、`actualCloseDate` を当日日付で自動セット（未設定時のみ）
3. **`lost` 遷移時**: `status` を `'lost'` に自動更新、`actualCloseDate` を当日日付で自動セット（未設定時のみ）
4. `updatedAt` を自動更新
5. `localStorage` にも即座に永続化（`nippou.opportunities.v1`）

---

### Seed データ: OPPORTUNITIES

c1〜c10 世帯に分散した 11 件がデフォルト seed として登録される。全 9 ステージ（approach / fact_finding / needs_analysis / proposal / negotiation / application / underwriting / issued / lost）を網羅。

| 案件 ID | 世帯 | ステージ | ステータス | 説明 |
|---|---|---|---|---|
| opp1 | c1 KOORO GILSON | proposal | open | 生命保険 + 医療保険 見直し |
| opp2 | c2 齋藤 和久 | negotiation | open | 医療保険 新規 |
| opp3 | c4 水野 幸重 | application | open | 自動車保険 更新 |
| opp4 | c6 鈴木 花代 | approach | open | 生命保険 見直し（初回） |
| opp5 | c8 高橋 誠 | fact_finding | open | 自動車保険 新規 |
| opp6 | c10 伊藤 幸子 | needs_analysis | open | 医療保険 + がん保険 |
| opp7 | c1 KOORO GILSON | issued | won | 自動車保険 受注済み |
| opp8 | c2 齋藤 和久 | lost | lost | 生命保険 失注（他社に決定）|
| opp9 | c3 暁和化学ゴム | underwriting | open | 法人 工場火災保険 |
| opp10 | c6 鈴木 花代 | fact_finding | open | 学資保険 検討 |
| opp11 | c4 水野 幸重 | approach | open | 生命保険 初回アプローチ |

---

### LocalStorage: `nippou.opportunities.v1`

`opportunities` 配列は **localStorage に即座に永続化** される（他エンティティとは異なり専用キーで管理）。

```typescript
// 読み込み: store 初期化時
const raw = window.localStorage.getItem('nippou.opportunities.v1');
if (raw) return JSON.parse(raw) as Opportunity[];
// else フォールバック: OPPORTUNITIES seed データ

// 書き込み: addOpportunity / updateOpportunity / deleteOpportunity / changeOpportunityStage 時
window.localStorage.setItem('nippou.opportunities.v1', JSON.stringify(updated));
```

---



---

## 補足: テスター第3回報告（2026-12-01）の案件モデル変更

詳細は DATA_MODEL.md 系の下記を参照: `revising` ステージ／`revisionDate`／`isDraft`／`channelOtherText`／`stageHistory.source`／`reachedMilestones.application,revision`。
本ファイル冒頭の「9 ステージ」表は旧設計。現行は 7 ステージ（`first_consult / lifeplan / proposed / revising / contract_pending / contract / issued`＋`lost`）で、旧名は `normalizeStage` で正規化される。

## 補足: テスター第3回報告の反映（2026-12-01 f337c0b / 7088e13 / 647bc80）

### OpportunityStage への「修正」追加（G2）
- `OpportunityStage` に `revising`（修正）を追加。順序は `first_consult → lifeplan → proposed → revising → contract_pending → contract → issued`（`lost` は別枠）。提案日以後に `revisionDate`（修正日）が入ると `stage=revising`。
- `ContractMilestones` に `revisionDate?: string`（修正日）を追加。`stageFromMilestones` / `STAGE_MILESTONE_KEY` が参照する。
- 証券回収・ポリシーレビューは**ステージにしない**（主上改訂）。商品付帯タスクとして実装（下記テンプレ2件）。

### タスクテンプレート追加（G2-b・`src/data/seed/sales.ts`）
| id | タイトル | scope / trigger | 期限（日後） | order |
|---|---|---|---|---|
| `tmpl_p_policy_collect` | 証券回収（既契約） | product / product_added（全カテゴリ） | 7 | 90 |
| `tmpl_p_policy_review` | ポリシーレビュー | product / product_added（全カテゴリ） | 14 | 91 |

既存 `tmpl_s_issued01`「証券回収」（成立時＝新契約証券の受領）とは別物。

### ProposalProduct.isDraft（G4）
- `isDraft?: boolean` — 保険料未確定の仮登録。true の間は保険料系の必須検証を免除（`validateProposalProduct`）。保険料を入力すると自動で false に戻る。入力 UI は `ProposalPremiumFields.tsx`。

### Person.isContractor（G6）
- `Person.isContractor?: boolean` — 世帯の契約者フラグ（複数可）。商品の契約者既定値の補完に使う（`backfillProposalContractors` / `collectContractorIds`）。世帯員一覧に「契約者」バッジ。
- 世帯主氏名を新規世帯登録時に同時入力できる（G5）。`createHouseholdWithHead` の `headName` 未指定時は従来挙動（世帯名=世帯主名のプレースホルダー人物）。プレースホルダー判定は `householdPlaceholder.ts`（`suggestHouseholdName` / `isPlaceholderHead`）。

### チャネル（G3）
- `Opportunity.channelOtherText?: string` — 「その他」選択時の自由記述。`ChannelSelect` の `onChange(channelId, otherText?)` で受け渡す。
- `salesChannels.ts` に親チャネル `ch_existing`（既存顧客・order 6）と `ch_other`（その他・order 99・自由入力併用）を追加。`mergeSalesChannels` により既存 localStorage へ読込時に冪等補完。

### 保険会社マスタ（G1・主上裁定 21:56）
- `insuranceCompanies.ts` に `ic_16` FWD生命、`ic_17` チューリッヒ生命（kind: life）を追加。`mergeInsuranceCompanies` で冪等補完。
- **保険会社の「その他（自由入力）」は却下**。保険会社はマスタ選択のみ（追加は管理画面のマスタ管理＝管理者のみ）。マスタ外の既存保存値は消さず「マスタ外: ◯◯（選び直してください）」と表示し、編集保存時はマスタ選択を必須とする（`insurerId` 必須）。

### 日報→案件の進捗反映（H1/H2）
- `stageHistory[]` に `source?: 'stage_selector' | 'activity_report'`（変更経路）と `sourceReportId?`（日報経由の報告ID）を追加。
- `reachedMilestones`（日報の局面到達）のキーに `application` / `revision` を追加（`firstConsult / lifePlan / proposal / revision / application / contract / established`）。
- `DeficiencyItem.sourceReportId?` — 日報の不備メモから転記した不備の重複防止キー（再保存で更新＝冪等）。
- 共通ロジック `computeOpportunityProgress`（`utils/opportunityProgress.ts`）と store の `applyOpportunityProgress`（`opportunityProgressSlice.ts`）に一本化。ステージ変更（`changeOpportunityStage`）と日報保存（`syncOppReportToNippou`）は同関数へ委譲し、経路による結果差を無くす。
  - 日報経路: チェック最大の局面へ前進のみ（`funnelIndex` が現ステージ以下なら段不変・日付は空欄のみ補完）。案件 `milestones` と各商品 `milestones` の両方に日付を適用。段が変わる時のみ `stage` / `stageHistory` / `status` / `actualCloseDate` / 到達時タスクを更新。`nextAction`/`nextActionDate` は最新報告のみ上書き。`confidence` 反映。
  - ステージ変更経路: 戻す場合は `clearLaterDates`（既定 true）。
- `effectiveStage` の律速計算から失注商品を除外。旧ステージ名（seed の `proposal` 等）は `normalizeStage` で比較（`taskGenerator` の `triggerStage` 比較修正）。
- `nippou.opportunities.v2` へ永続化。既存 localStorage / seed は読込時の冪等補完で保護（SEED_VERSION は据え置き）。

