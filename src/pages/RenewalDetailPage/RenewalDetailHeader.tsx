import { ChevronLeft, ChevronRight, RefreshCw, Users } from "lucide-react";
import { Link } from "react-router-dom";
import type { RenewalCase, User } from "../../types";
import {
  RENEWAL_STATUS_OPTIONS,
  RENEWAL_PRODUCT_TYPE_LABEL,
  RENEWAL_STATUS_COLOR,
  LEGACY_RENEWAL_LOST_LABEL,
} from "../../utils/renewalLabels";
import { needsLegacyReview } from "../../utils/migrations/renewalCases";
import { calcYoY, formatYoY, yoyColorClass } from "../../utils/renewalYoY";
import { TAB_ITEMS, type Tab } from "./renewalTabs";

const STATUS_COLOR = RENEWAL_STATUS_COLOR;

interface RenewalDetailHeaderProps {
  rc: RenewalCase;
  ownerUser: User | undefined;
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  onBack: () => void;
  onStatusChange: (next: RenewalCase["status"]) => void;
  goPrev: () => void;
  goNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  currentIndex: number;
  total: number;
  daysToMaturity: number | null;
  daysFcToMaturity: number | null;
  daysProcToMaturity: number | null;
}

export function RenewalDetailHeader({
  rc,
  ownerUser,
  tab,
  onTabChange,
  onBack,
  onStatusChange,
  goPrev,
  goNext,
  hasPrev,
  hasNext,
  currentIndex,
  total,
  daysToMaturity,
  daysFcToMaturity,
  daysProcToMaturity,
}: RenewalDetailHeaderProps) {
  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4 min-w-0">
      <div className="flex items-start gap-3">
        <button
          onClick={onBack}
          className="mt-0.5 p-1.5 rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0"
          aria-label="一覧に戻る"
        >
          <ChevronLeft className="w-5 h-5 text-gray-500" />
        </button>
        {/* ── T5-04: 横カルーセル（前／次・件数） ── */}
        <div className="mt-0.5 flex items-center gap-1 flex-shrink-0">
          <button
            onClick={goPrev}
            disabled={!hasPrev}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="前の案件"
            title="前の案件 (←)"
          >
            <ChevronLeft className="w-4 h-4 text-gray-500" />
          </button>
          {currentIndex >= 0 && (
            <span className="text-xs text-gray-500 tabular-nums select-none min-w-[3.5rem] text-center">
              {currentIndex + 1}/{total}件
            </span>
          )}
          <button
            onClick={goNext}
            disabled={!hasNext}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="次の案件"
            title="次の案件 (→)"
          >
            <ChevronRight className="w-4 h-4 text-gray-500" />
          </button>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <RefreshCw className="w-4 h-4 text-blue-500 flex-shrink-0" />
            <h1 className="text-lg font-bold text-gray-900 truncate">
              {rc.contractorName}
              {rc.groupName && (
                <span className="ml-2 text-sm font-normal text-gray-500">
                  {rc.groupName}
                </span>
              )}
            </h1>
            {/* ステータスバッジ（クリックで変更） */}
            <select
              value={rc.status}
              onChange={(e) =>
                onStatusChange(e.target.value as RenewalCase["status"])
              }
              className={`px-2 py-0.5 rounded-full text-xs font-medium border-0 cursor-pointer focus:ring-2 focus:ring-blue-300 ${STATUS_COLOR[rc.status]}`}
            >
              {RENEWAL_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {needsLegacyReview(rc) && (
              <span
                data-testid="legacy-renewal-lost"
                className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-yellow-100 text-yellow-800"
              >
                {LEGACY_RENEWAL_LOST_LABEL}
              </span>
            )}
            {/* M2: 世帯情報リンク */}
            <Link
              to={`/households/${rc.householdId}`}
              className="ml-1 flex items-center gap-1 text-xs text-blue-600 hover:underline"
            >
              <Users className="w-3.5 h-3.5" />
              世帯情報を見る
            </Link>
          </div>
          {/* メタ情報行 */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-gray-500">
            <span>
              <span className="text-gray-400">担当:</span>{" "}
              {ownerUser?.name ?? "—"}
            </span>
            <span>
              <span className="text-gray-400">保険会社:</span> {rc.insurer}
            </span>
            <span>
              <span className="text-gray-400">種目:</span>{" "}
              {RENEWAL_PRODUCT_TYPE_LABEL[rc.productType]}
            </span>
            <span>
              <span className="text-gray-400">満期日:</span>{" "}
              <span
                className={
                  daysToMaturity !== null && daysToMaturity <= 60
                    ? "text-orange-600 font-medium"
                    : ""
                }
              >
                {rc.maturityDate}
                {daysToMaturity !== null && (
                  <span className="ml-1">
                    (
                    {daysToMaturity <= 0 ? "期限切れ" : `${daysToMaturity}日後`}
                    )
                  </span>
                )}
              </span>
            </span>
            {rc.prevYearPremium != null && (
              <span>
                <span className="text-gray-400">前年保険料:</span> ¥
                {rc.prevYearPremium.toLocaleString()}
              </span>
            )}
            <span>
              <span className="text-gray-400">更改保険料:</span>{" "}
              {rc.survey?.consult?.renewedPremium != null
                ? `¥${rc.survey.consult.renewedPremium.toLocaleString()}`
                : "—"}
            </span>
            {(() => {
              const y = calcYoY(rc);
              return (
                <span data-testid="detail-yoy">
                  <span className="text-gray-400">前年比:</span>{" "}
                  <span className={yoyColorClass(y)}>
                    {formatYoY(y, rc.status)}
                  </span>
                </span>
              );
            })()}
            {daysFcToMaturity !== null && (
              <span>
                <span className="text-gray-400">満期日-FC日:</span>{" "}
                {daysFcToMaturity}日
              </span>
            )}
            {daysProcToMaturity !== null && (
              <span>
                <span className="text-gray-400">満期日-更改日:</span>{" "}
                {daysProcToMaturity}日
              </span>
            )}
          </div>
        </div>
      </div>

      {/* タブバー */}
      <nav className="flex gap-1 mt-3 -mb-px min-w-0 overflow-x-auto" data-testid="renewal-tab-bar">
        {TAB_ITEMS.map((item) => (
          <button
            key={item.key}
            onClick={() => onTabChange(item.key)}
            className={`flex items-center gap-1.5 px-4 py-2 whitespace-nowrap shrink-0 text-sm font-medium border-b-2 transition-colors ${
              tab === item.key
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
