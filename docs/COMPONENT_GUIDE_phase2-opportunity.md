## Phase 2: 商談案件関連コンポーネント (97cabc9 2026-06-09)

---

## StageBadge (`src/components/opportunity/StageBadge.tsx`)

**役割**: 商談案件のステージを色・絵文字付きのバッジとして表示する。

### Props

```typescript
interface Props {
  stage: OpportunityStage;
  size?: 'sm' | 'md' | 'lg';   // デフォルト: 'md'
  showEmoji?: boolean;         // デフォルト: true
}
```

### ステージ別色・絵文字対応表 (STAGE_META)

| ステージ | ラベル | 絵文字 | Tailwind色クラス |
|---|---|---|---|
| `approach` | アプローチ | 🌱 | `bg-gray-100 text-gray-700` |
| `fact_finding` | ヒアリング | 🔍 | `bg-blue-100 text-blue-700` |
| `needs_analysis` | ニーズ分析 | 📊 | `bg-indigo-100 text-indigo-700` |
| `proposal` | 設計書提示 | 📄 | `bg-purple-100 text-purple-700` |
| `negotiation` | 検討中 | 💬 | `bg-yellow-100 text-yellow-700` |
| `application` | 申込書記入 | ✍️ | `bg-orange-100 text-orange-700` |
| `underwriting` | 査定中 | 🏥 | `bg-pink-100 text-pink-700` |
| `issued` | 証券発行 | 🎉 | `bg-green-100 text-green-700` |
| `lost` | 失注 | ❌ | `bg-red-100 text-red-600` |

### サイズ別 CSS

| size | CSS クラス |
|---|---|
| `sm` | `text-xs px-1.5 py-0.5` |
| `md` | `text-sm px-2 py-0.5` |
| `lg` | `text-base px-3 py-1` |

### 使用例

```tsx
// 標準表示
<StageBadge stage="proposal" />

// 小さめ、絵文字なし
<StageBadge stage="issued" size="sm" showEmoji={false} />

// 大きめ
<StageBadge stage="lost" size="lg" />
```

---

## StageSelector (`src/components/opportunity/StageSelector.tsx`)

**役割**: 商談案件のステージを変更するインライン UI。`changeOpportunityStage()` を内部で呼び出す。

### Props

```typescript
interface Props {
  opportunity: Opportunity;  // 変更対象の案件
  onClose?: () => void;      // キャンセル・保存後に呼ばれる
  compact?: boolean;         // true 時はパディング・ボーダーなしのコンパクト表示
}
```

### 主要振る舞い

- 選択ダウンで全 9 ステージを表示（絵文字 + ラベル）
- `stage === 'lost'` 選択時は LostReason セレクトボックス（必須）+ 詳細ブランク（任意）を追加展開
- `stage === 'issued'` または `stage === 'lost'` 時は変更メモ入力欄を非表示（終端ステージはメモ不要）
- 「ステージを更新」ボタン:
  - 変更なし: `disabled` + ラベル「変更なし」
  - 失注遷移: `bg-red-500`
  - 受注遷移: `bg-green-500`
  - その他: `bg-blue-500`

### 使用例

```tsx
// OpportunityDetailPage 内でインライン展開
{editingStage && (
  <StageSelector
    opportunity={opp}
    onClose={() => setEditingStage(false)}
  />
)}

// BlockModal 内でコンパクト表示
<StageSelector
  opportunity={selectedOpportunity}
  compact={true}
  onClose={() => setShowStageSelector(false)}
/>
```

---

## OpportunityCombobox (`src/components/opportunity/OpportunityCombobox.tsx`)

**役割**: 商談案件を検索・選択するコンボボックス。BlockModal 内で使用。

### Props

```typescript
interface Props {
  householdId?: string;         // 指定時はその世帯の案件のみ表示
  value?: string;               // 選択中の Opportunity.id
  onChange: (id: string | undefined) => void;
  onCreateNew?: (householdId: string) => void;  // 新規作成コールバック
  placeholder?: string;
}
```

### 主要振る舞い

- `householdId` が指定された場合、その世帯の商談案件のみを表示
- マウスアウトまたは Escape でドロップダウンを閉じる
- 「新規案件を作成」オプション: `onCreateNew` が指定された場合は `QuickOpportunityModal` へ。
- ステージとカテゴリををサブテキストで表示

### 使用例

```tsx
// BlockModal 内
<OpportunityCombobox
  householdId={state.block.customerId}
  value={state.block.opportunityId}
  onChange={opportunityId => {
    onChange(s => ({ ...s, block: { ...s.block, opportunityId } }));
    setShowStageSelector(false);
  }}
/>
```

---

## QuickOpportunityModal (`src/components/opportunity/QuickOpportunityModal.tsx`)

**役割**: 簡易な商談案件作成モーダル。`OpportunityCombobox` および `OpportunitiesPage` から呼び出される。

### Props

```typescript
interface Props {
  householdId: string;                     // 作成先世帯
  householdName: string;                   // モーダルヘッダーに表示
  onCreated: (opportunityId: string) => void;  // 作成後に呼ばれる
  onClose: () => void;
}
```

### フォーム構成

| フィールド | 入力形式 | 必須 |
|---|---|---|
| 案件名 | テキスト入力（未入力時は自動: 「{世帯名} {カテゴリ}見直し」。手入力後は上書きしない） | ✅ |
| 初期ステージ | セレクトボックス | — (approach – negotiation の 4 ステージのみ) |
| 検討カテゴリ | チェックボックス (10 種) | — |
| メモ | テキストエリア | — |

### 主要振る舞い

- 案件名必須バリデーション（空文字列で保存不可）
- 保存: `addOpportunity()` を呼び出し、作成された案件の ID を `onCreated` で返す
- `status: 'open'` / `needsAnalysisDone: false` / `illustrationProvided: false` は自動設定

### 使用例

```tsx
// OpportunitiesPage から
<QuickOpportunityModal
  householdId="c1"
  householdName="KOORO GILSON"
  onCreated={(id) => navigate(`/opportunities/${id}`)}
  onClose={() => setShowQuickAdd(false)}
/>
```

---

## ProposalProductEditModal (`src/components/opportunity/ProposalProductEditModal.tsx`)

**役割**: `ProposalProduct`（提案商品）の追加・編集モーダル。`OpportunityDetailPage` の「提案商品」タブから呼び出される。

### Props

```typescript
interface Props {
  product?: ProposalProduct | null;  // null/undefined = 新規追加モード
  persons: Person[];                  // 被保険者選択用世帯員一覧
  onSave: (product: ProposalProduct) => void;
  onClose: () => void;
}
```

### フォーム構成

| フィールド | 入力形式 | 必須 | 備考 |
|---|---|---|---|
| 商品カテゴリ | セレクトボックス | ✅ | 10 カテゴリ |
| 保険会社 | セレクト（保険会社マスタ） | ✅ | 商品名の候補を絞る（W7） |
| 商品名 | テキスト + 候補（保険商品マスタ・保険会社で絞込） | ✅ | 候補外の自由入力可（W7） |
| 契約者 / 被保険者 | セレクト（世帯員）＋「世帯外」 | ✅ | 世帯外選択で氏名（必須）・関係（任意）を入力＝`contractorExternal` / `insuredExternal`（W10） |
| 月払額 | 数値 | ✅ | 円 |
| 保険金額 | 数値 | — | 円 |
| メモ | テキスト | — | |

### 主要振る舞い

- 新規追加時は `uid()` で新規 ID を生成
- 編集時は既存 `product.id` を維持
- 保存後、`totalMonthlyPremium` の再計算は 呼び元 (`OpportunityDetailPage`) で実施

### 使用例

```tsx
// 新規追加
<ProposalProductEditModal
  product={null}
  persons={getPersonsByHousehold(opp.householdId)}
  onSave={(p) => handleSaveProduct(p)}
  onClose={() => setEditProduct(undefined)}
/>

// 編集
<ProposalProductEditModal
  product={existingProduct}
  persons={persons}
  onSave={(p) => handleSaveProduct(p)}
  onClose={() => setEditProduct(undefined)}
/>
```

---

## 工程H改修ノート — OpportunityDetailPage (2026-10-20 beb4e00)

### タブ構成変更

| タブキー | ラベル（変更前→変更後） | 常時表示 |
|---|---|---|
| `overview` | 概要（変更なし） | ✓ |
| `products` | 提案商品（変更なし） | ✓ |
| `activities` | 活動履歴（変更なし） | ✓ |
| `tasks` | `todos`/"TODO" → **`tasks`/"☑️ タスク (N)"**（常時タブ表示化） | ✓ |
| `issued_policies` | `issued_policies`/"契約発行" → **"📜 保険商品 (N)"**（常時タブ表示化） | ✓ |

### IssuedPoliciesTab 表示仕様

- `HouseholdDetailPage/PoliciesSection.tsx` 準拠の表示形式に統一。
- 各行: PolicyStatusBadge + 商品名 + 保険会社 + 月払額。

### OverviewTab 変更

- **ステージ変更履歴セクション削除**: 活動履歴タブと内容が重複するため削除。
- ステージ変更自体（`changeOpportunityStage()` / `StageSelector`）は引き続き有効。

---

## 工程H追補改修ノート — OpportunityDetailPage / TaskListPreview (2026-10-20 e4664a4)

### OpportunityDetailPage — 3列レイアウト化

**変更**: ページレイアウトを2段構成（本文 + タブ群）から「詳細＋タスク＋履歴」3列構造に変更。

| 列 | 役割 | 幅 |
|---|---|---|
| 左 | 本文（基本情報・提案商品・概要） | 可変（`flex-1`） |
| 中 | タスクaside | `w-72` (固定) |
| 右 | 活動履歴aside | `w-80` (固定) |

- `lg:flex lg:gap-4` でラップ; lg未満（モバイル）は縦積み
- 中・右列は `<aside>` 要素で意味的に区分

### OpportunityDetailPage — タブ統合

**廃止タブ**: `tasks`（タスク）、`products`（提案商品）

**統合先**:
- タスク → 中央aside（常時表示）
- 提案商品 → `overview`（概要）タブ内に組み込み

**残存タブ構成（e4664a4時点）**:

| タブキー | ラベル | 備考 |
|---|---|---|
| `overview` | 概要 | 提案商品セクションを含む |
| `activities` | 活動履歴 | 変更なし |
| `issued_policies` | 📜 保険商品 (N) | 前回beb4e00で常時表示化済み |

### TaskListPreview — 展開タスク行インデント

**ファイル**: `src/pages/opportunities/TaskListPreview.tsx`（または `src/components/TaskListPreview.tsx`）

**変更**: 商談一覧の展開タスク行に `pl-[148px]` を付与。
- 保険商品名カラム（左端から約148px）と縦揃えになるよう調整
- 商談行の展開（accordion）に連動してインデント付きで表示



---

## 工程H追補②改修ノート — TasksTab / ProductsTab / TaskListPreview (2026-10-20 94aed33)

### TasksTab — タスク追加フォームに担当者 select 追加

**ファイル**: `src/pages/OpportunityDetailPage/TasksTab.tsx`（192行）

**変更**:
- `TasksTabProps` に `users?: User[]` を追加
- `taskDraft` の初期値に `ownerId: opp.ownerId ?? ""` を追加
- タスク追加フォーム内に `<select>` を追加（`users` が非空のときのみ表示）
- `onAdd` 時の `ownerId` は `taskDraft.ownerId || opp.ownerId` を使用

```typescript
interface TasksTabProps {
  opp: Opportunity;
  users?: User[];          // ← 追加
  onToggle: ...;
  onAdd: ...;
  onUpdate: ...;
  onDelete: ...;
}
```

---

### ProductsTab — 商品付帯タスクを提案商品カード内へ移動

**ファイル**: `src/pages/OpportunityDetailPage/ProductsTab.tsx`（174行）

**変更**:
- `ProductsTabProps` に `onToggleTask?: (taskId: string, done: boolean) => void` を追加
- 各提案商品カード末尾に「商品付帯タスク」ブロックを追加
- フィルタ条件: `t.scope === "product" && t.productId === pp.id`
- チェックボックスで `done` トグル（`onToggleTask` 経由）
- 優先度バッジ（`PRIORITY_LABEL` / `PRIORITY_CLASS`）・期日を表示

**TasksTab からの削除**: `scope === "product"` タスクの「商品付帯タスク」セクションを `TasksTab.tsx` から削除。`TasksTab` は `scope === "opportunity"` タスクのみ表示する。

---

### TaskListPreview — スペーサー方式インデント整列

**ファイル**: `src/pages/opportunities/TaskListPreview.tsx`（157行）

**変更**: 前回 e4664a4 で `pl-[148px]` 固定値を設定していたインデントを、スペーサー div 方式に変更。

| 要素 | 実装 |
|---|---|
| スペーサー | `<div className="w-12 shrink-0" />` (= 48px、親テーブル契約者列幅に対応) |
| タスク内容 | `<div className="flex items-center gap-2 flex-1 px-4 pr-4">` |

- 未完了タスク行・完了件数トグル行・完了タスク行の全3種を統一方式に変更
- 親テーブルの契約者列（`pl-8+px-4 = 48px`）と案件名列起点を正確に整列

---

## 新規案件作成の3ペイン化ノート (2026-11-08 e12af1a)

詳細な画面仕様は `UI_SPEC_pages.md` の「NewOpportunityPage」。ここでは部品と共通化のみ記す。

### 新規・変更コンポーネント

| ファイル | 役割 |
|---|---|
| `src/pages/NewOpportunityPage.tsx` | 3 ペインのページ本体（旧 `NewOpportunityForm.tsx` は削除） |
| `src/pages/NewOpportunityPage/PaneShell.tsx` | Props `{ no: 1\|2\|3; title; headingId?; disabled?; disabledHint?; children }`。番号丸＋見出し。`disabled` で `opacity-50 pointer-events-none`＋`aria-disabled`＋案内文。スマホはカード化 |
| `HouseholdPickPane` / `HouseholdRow` / `QuickHouseholdInlineForm` / `HouseholdMembersBlock` | ①世帯ペイン。`HouseholdMembersBlock` は `autoOpenAdd` で新規世帯直後に追加フォームを開く |
| `OpportunityDraftPane` | ②案件ペイン。Props `{ householdId, draft, onChange, error }` |
| `ProposalProductsPane` | ③提案商品ペイン。Props `{ householdId, products, onChange }` |
| `newOpportunityDraft.ts` | 下書き型 `OpportunityDraft` と純関数（`makeInitialDraft` / `resolveDefaultOwnerId` / `isDraftDirty` / `validateDraft` / `buildOpportunityInput` / `sumMonthlyPremium` / `formatMonthlyTotal` / `toggleIn`、`INITIAL_STAGES`） |
| `useNewOpportunityDraft.ts` | `useState` の薄い包み（`draft/update/reset/isDirty/error/setError`） |
| `useHouseholdSelection.ts` | 世帯選択と切替確認（`requestSelect/confirmSwitch/cancelSwitch/selectCreated`、`pendingId`、`justCreatedId`）。`resolveInitialHouseholdId` も export |

### 共通部品の切り出し（既存画面の見た目は不変）

- `src/components/household/PersonInlineAddForm.tsx`: 世帯員(構成員)インライン追加フォーム。`PersonsPane`（世帯一覧②）から中身を変えずに切り出し、新規案件①でも共用。Props `{ householdId, title?='構成員を追加', defaultRelation?='spouse', onDone, onCancel? }`。入力は名前・続柄・年収
- `src/components/opportunity/proposalProductMeta.ts`: `PRODUCT_CATEGORY_LABELS`（10 カテゴリ）/ `COMMON_INSURERS` / `newProposalProductId()`（`pp_{時刻}_{乱数}`）/ `emptyProposalProduct()`。.tsx から関数を export すると react-refresh の lint に掛かるため .ts に分離
- `ProposalProductFormFields.tsx`: 提案商品フォーム本体と `validateProposalProduct`（「商品名は必須です」「保険会社は必須です」「月払額を入力してください」）。`datalistId` を props にして、モーダルとインラインが同時に DOM にあっても id が衝突しない（モーダルは `insurers-list`）
- `ProposalProductInlineForm.tsx`: Props `{ mode: 'add'|'edit'; initial?; householdId; onSave; onCancel }`。add は新規 id、edit は `initial.id` を維持
- `ProposalProductEditModal`: 上記 FormFields を使う形に整理（Props・フォーム構成・振る舞いは上の節のとおり不変）。`ProposalProductListEditor` は据え置き
- `QuickOpportunityModal` は日報 BlockModal 用として残存（新規案件の導線では使わない）
- `OpportunityDetailPage/ProductsTab`: 合計表示を `formatMonthlyTotal` に変更（「合計月払 ¥… / 月」）


---

## W7〜W10 追従（2026-12-04 / commit d2ad2e9）

### 新規案件の即時登録モーダル（QuickOpportunityModal・W7）
- 案件名: `autoTitle()`（`pages/NewOpportunityPage/newOpportunityDraft.ts`）で自動生成。`titleTouched` が真になったら自動更新を止める。
- 対象者: 「全員を選ぶ / 全員を外す」ボタン（`data-testid="quick-target-all"`）。
- 確度: 必須マーク付き・先頭は「（選択してください）」。未選択は保存不可（「確度を選んでください」）。
- チャネル: `ChannelSelect`（`pages/HouseholdBatchEntryPage/ChannelSelect.tsx` を流用）で必須。`ch_other` は自由記述必須（「チャネルを選んでください」）。
- 前段の日付（商談日）は商談日に追従。

### 提案商品フォーム（ProposalProductFormFields・W7/W10）
- 並び: 保険会社 → 商品名。
- 保険会社は保険会社マスタの選択式。商品名は保険商品マスタ（`insuranceProductSlice`）から `insurerId` で絞った候補を datalist 表示（`productCandidates`）。候補外の入力は可。
- **チャネル欄は削除**（案件側に一本化）。
- 契約者・被保険者: 世帯員選択＋「世帯外」。世帯外時は氏名（必須）・関係（任意）を入力し `contractorExternal` / `insuredExternal` を保存（W10 案A）。世帯外の人は Person に登録しない。
- 表示名は `utils/proposalPartyName.ts`（`{氏名}（世帯外）` / `{氏名}（世帯外・{関係}）`）。

### 保険商品マスタ管理（AdminPage 📦 保険商品・W7）
- `pages/admin/InsuranceProductsTab.tsx`。表示は /admin 内。編集可否は `AdminPage` が渡す `canEdit`（= `canEditAdmin`）で制御。
- 保存先 localStorage `nippou.insuranceProducts.v1`。初期値 `data/insuranceProducts.ts`（仮データ・主上提供の正式リストに差し替え予定）。

### 活動記録モーダル（OpportunityReportModal・W8）
- `components/opportunityReport/OpportunityReportModal.tsx`: 案件詳細から `?record=new|<reportId>` で開く。Props `{ opportunityId; reportId?; onClose }`。過去報告一覧は出さない。
- `components/opportunityReport/useOpportunityReportEditor.tsx`: 保存・離脱確認・同日報告の案内（`SAME_DAY_NOTICE`）・フォーム状態を集約。`OpportunityReportPage` も同フックを使用。
- `components/opportunityReport/ReportAutoSyncNote.tsx`: 日報・案件への自動反映の注記。

### 活動時刻欄（W9）
- 開始・終了（任意・HH:mm）。開始のみ→終了は +30 分。終了≦開始はエラー。
- 入力 UI: `pages/opportunityReport/ReportForm.tsx`（時刻欄・`validateActivityTimes` で検証）。モーダル版も同じ保存フック経由。
- ロジック: `utils/activityTime.ts`（`resolveActivityTimes` / `validateActivityTimes` / `nextFreeSlot`）。時刻なし配置は「実績列の既存ブロックの最も遅い終了の直後30分」・ブロックなし 09:00–09:30・24:00 超は 23:30–24:00。保存時の配置は `store/_slices/oppActivitySlice.ts`。

### 世帯外表示（W10）
- `utils/proposalPartyName.ts`: `externalPartyLabel` / `resolvePartyName` / `contractorDisplayName` / `insuredDisplayName`。提案商品一覧・Policy 表示で共用。

### 合計表示（据え置き）
- `OpportunityDetailPage/ProductsTab` の合計は `formatMonthlyTotal`（「合計月払 ¥… / 月」）。
