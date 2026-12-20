import type { RenewalContactRecord } from "../../types/renewal";
import {
  formatDayCount,
} from "../../utils/renewalDays";
import { RENEWAL_CONTACT_RESULT_OPTIONS } from "../../utils/renewalLabels";

export function FieldLabel({
  children,
  note,
}: {
  children: React.ReactNode;
  note?: string;
}) {
  return (
    <label className="block mb-1">
      <span className="block text-xs font-medium text-gray-600">{children}</span>
      {note && (
        <span className="block text-[11px] font-normal text-gray-400 leading-tight">
          {note}
        </span>
      )}
    </label>
  );
}

export function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
        {subtitle && (
          <p className="text-[11px] text-gray-400 mt-0.5">{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  );
}

/** 算出日数のバッジ表示（太字・符号付き） */
export function ComputedDays({
  label,
  note,
  value,
}: {
  label: string;
  note?: string;
  value: number | null;
}) {
  return (
    <div className="rounded-lg bg-blue-50/60 border border-blue-100 px-3 py-2">
      <div className="text-[11px] font-medium text-blue-700">{label}</div>
      {note && <div className="text-[10px] text-blue-400 mb-0.5">{note}</div>}
      <div className="text-sm font-bold text-blue-900 tabular-nums">
        {formatDayCount(value)}
      </div>
    </div>
  );
}

/** コンタクト履歴の表示モード（読み取り専用） */
export function ContactReadView({ contacts }: { contacts: RenewalContactRecord[] }) {
  if (contacts.length === 0) {
    return (
      <p className="text-xs text-gray-400">
        接触記録はまだありません。「編集」から入力できます。
      </p>
    );
  }
  return (
    <div className="space-y-1.5">
      {contacts.map((c) => {
        const resultLabel =
          RENEWAL_CONTACT_RESULT_OPTIONS.find((o) => o.value === c.result)
            ?.label ?? c.result;
        return (
          <div
            key={c.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-gray-700"
          >
            <span className="text-gray-500 whitespace-nowrap w-28 shrink-0">
              {c.date ?? "—"}
              {c.time && (
                <span className="ml-1 text-gray-400">{c.time}</span>
              )}
            </span>
            <span className="text-gray-600 whitespace-nowrap">{resultLabel}</span>
            {c.memo && (
              <span className="text-gray-500 text-xs">{c.memo}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
