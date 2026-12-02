import { useState } from "react";
import { X } from "lucide-react";
import type { HouseholdType } from "../../types";
import { useAppStore } from "../../store";
import { PREFECTURES } from "../../data/prefectures";
import { parseAnnualIncome } from "../../utils/annualIncome";
import { ChannelSelect } from "../../pages/HouseholdBatchEntryPage/ChannelSelect";
import { SameNameHouseholdNotice } from "../../pages/NewOpportunityPage/SameNameHouseholdNotice";
import {
  createHouseholdWithHead,
  HEAD_NAME_REQUIRED_MESSAGE,
  headNameLabel,
} from "../../utils/createHouseholdWithHead";
import { useSameNameGuard } from "./useSameNameGuard";

// =====================================================
// QuickHouseholdModal — 日報から呼べる世帯クイック作成モーダル
// 工程C改修: 区分2値化 / エリア都道府県+市区町村 / 主担当初期値=currentUser / チャネル選択
// =====================================================

const TYPE_LABELS: Record<HouseholdType, string> = {
  individual: "個人",
  corporate: "法人",
};

export interface QuickHouseholdModalProps {
  onCreated: (
    customerId: string,
    opts: { continueToOpportunity: boolean },
  ) => void;
  onClose: () => void;
}

export function QuickHouseholdModal({
  onCreated,
  onClose,
}: QuickHouseholdModalProps) {
  const { addCustomer, addPerson, updateCustomer, currentUserId, users } =
    useAppStore();

  const [name, setName] = useState("");
  const [type, setType] = useState<HouseholdType>("individual");
  const [prefecture, setPrefecture] = useState("");
  const [city, setCity] = useState("");
  const [primaryUserId, setPrimaryUserId] = useState(currentUserId);
  const [channelId, setChannelId] = useState<string | undefined>(undefined);
  const [headName, setHeadName] = useState("");
  const [income, setIncome] = useState("");
  const [incomeError, setIncomeError] = useState("");
  const [memo, setMemo] = useState("");

  // バリデーションエラー
  const [nameError, setNameError] = useState("");
  const [prefectureError, setPrefectureError] = useState("");
  const [cityError, setCityError] = useState("");
  const [headNameError, setHeadNameError] = useState("");

  const activeUsers = users.filter((u) => u.status === "active");
  // W6b 裁定⑤: 同名世帯があれば保存前に確認。「この世帯を開く」は既存世帯を選択して閉じる
  const { guard, dialog } = useSameNameGuard((id) =>
    onCreated(id, { continueToOpportunity: false }),
  );

  const validate = (): boolean => {
    let ok = true;
    if (!headName.trim()) {
      setHeadNameError(HEAD_NAME_REQUIRED_MESSAGE);
      ok = false;
    }
    if (!name.trim()) {
      setNameError("世帯名は必須です");
      ok = false;
    }
    if (!prefecture) {
      setPrefectureError("都道府県を選択してください");
      ok = false;
    }
    if (!city.trim()) {
      setCityError("市区町村を入力してください");
      ok = false;
    }
    const inc = parseAnnualIncome(income);
    setIncomeError(inc.error ?? "");
    if (inc.error) ok = false;
    return ok;
  };

  const handleSubmit = (continueToOpportunity: boolean) => {
    if (!validate()) return;

    guard({ name, headName }, () => {
      // area = 「都道府県 市区町村」スペース連結（後方互換）
      const area = `${prefecture} ${city.trim()}`;
      // D/E・W6b 裁定④: 世帯主（法人は代表者）を世帯員1人目として登録（顧客一覧と共通ヘルパー）
      const id = createHouseholdWithHead(
        { addCustomer, addPerson, updateCustomer },
        {
          name,
          headName,
          type,
          primaryUserId: primaryUserId || currentUserId,
          annualIncome: parseAnnualIncome(income).value,
          area,
          memo: memo.trim(),
          channelId,
        },
      );
      if (id) onCreated(id, { continueToOpportunity });
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b sticky top-0 bg-white z-10">
          <h2 className="font-semibold text-gray-800">🏠 新規世帯を作成</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* 世帯名 — 必須 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              世帯名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                nameError ? "border-red-400" : "border-gray-300"
              }`}
              placeholder="例: 田中家、ABC商事"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameError("");
              }}
              autoFocus
            />
            {nameError && (
              <p className="text-xs text-red-500 mt-1">{nameError}</p>
            )}
            <SameNameHouseholdNotice
              name={name}
              headName={headName}
              onUseExisting={(id) =>
                onCreated(id, { continueToOpportunity: false })
              }
            />
          </div>

          {/* 区分 — 個人/法人の2値 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              区分
            </label>
            <div className="flex gap-2">
              {(["individual", "corporate"] as HouseholdType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                    type === t
                      ? "border-blue-500 bg-blue-50 text-blue-700 font-medium"
                      : "border-gray-200 hover:border-gray-300 text-gray-600"
                  }`}
                >
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          {/* エリア — 都道府県セレクト + 市区町村テキスト (両方必須) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              エリア <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              {/* 都道府県 */}
              <div className="flex-none w-36">
                <select
                  value={prefecture}
                  onChange={(e) => {
                    setPrefecture(e.target.value);
                    setPrefectureError("");
                  }}
                  className={`w-full border rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    prefectureError
                      ? "border-red-400 bg-red-50"
                      : "border-gray-300"
                  }`}
                >
                  <option value="">都道府県</option>
                  {PREFECTURES.map((p) => (
                    <option key={p.code} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              {/* 市区町村 */}
              <div className="flex-1">
                <input
                  type="text"
                  className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    cityError ? "border-red-400 bg-red-50" : "border-gray-300"
                  }`}
                  placeholder="例: 渋谷区、豊島区"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setCityError("");
                  }}
                />
              </div>
            </div>
            {prefectureError && (
              <p className="text-xs text-red-500 mt-1">{prefectureError}</p>
            )}
            {!prefectureError && cityError && (
              <p className="text-xs text-red-500 mt-1">{cityError}</p>
            )}
          </div>

          {/* 主担当 — 初期値=ログインユーザー */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              主担当
            </label>
            <select
              value={primaryUserId}
              onChange={(e) => setPrimaryUserId(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {activeUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          {/* チャネル — 任意 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              チャネル <span className="text-gray-400 text-xs">(任意)</span>
            </label>
            <ChannelSelect
              channelId={channelId}
              onChange={(val) => setChannelId(val || undefined)}
            />
          </div>

          {/* 世帯主氏名 — 必須 (D/E)。法人は「代表者/世帯主」(W6b) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {headNameLabel(type)} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                headNameError ? "border-red-400 bg-red-50" : "border-gray-300"
              }`}
              aria-label={headNameLabel(type)}
              placeholder={type === "corporate" ? "例: 代表 山田 太郎" : "例: 田中 太郎"}
              value={headName}
              onChange={(e) => {
                setHeadName(e.target.value);
                setHeadNameError("");
              }}
            />
            {headNameError && (
              <p role="alert" className="text-xs text-red-500 mt-1">
                {headNameError}
              </p>
            )}
            <p className="text-xs text-gray-400 mt-1">
              世帯主として世帯員1人目に登録されます
            </p>
          </div>

          {/* 世帯主年収 — 任意 (B6) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              世帯主年収（万円）{" "}
              <span className="text-gray-400 text-xs">(任意)</span>
            </label>
            <input
              type="number"
              min={0}
              className="w-40 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="例: 500"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
            />
            {incomeError && (
              <p role="alert" className="text-xs text-red-500 mt-1">
                {incomeError}
              </p>
            )}
          </div>

          {/* メモ — 任意 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              メモ <span className="text-gray-400 text-xs">(任意)</span>
            </label>
            <textarea
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={2}
              placeholder="特記事項など"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 justify-end px-5 pb-4 flex-wrap sticky bottom-0 bg-white pt-2 border-t">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            className="px-4 py-2 text-sm text-white bg-blue-500 hover:bg-blue-600 rounded-lg"
          >
            作成して選択
          </button>
          <button
            type="button"
            onClick={() => handleSubmit(true)}
            className="px-4 py-2 text-sm text-white bg-indigo-500 hover:bg-indigo-600 rounded-lg"
          >
            作成して続けて商談
          </button>
        </div>
      </div>
      {dialog}
    </div>
  );
}
