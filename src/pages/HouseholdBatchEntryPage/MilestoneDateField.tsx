import { DateInput } from "../../components/common/DateInput";
// B-2b: マイルストーン日付フィールド（小コンポーネント）

interface MilestoneDateFieldProps {
  label: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  today: string;
  /** 空欄の下に「今日」ボタンを出すか（案件詳細では誤入力防止のため出さない） */
  showToday?: boolean;
  disabled?: boolean;
  title?: string;
  /** 欄の下に出す補足（商品ごとに値が違うときの案内など） */
  note?: string;
}

export function MilestoneDateField({
  label,
  value,
  onChange,
  today,
  showToday = true,
  disabled,
  title,
  note,
}: MilestoneDateFieldProps) {
  return (
    <div className="flex flex-col gap-0.5">
      <label className="block text-[10px] text-gray-500">{label}</label>
      <DateInput
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
        aria-label={label}
        disabled={disabled}
        title={title}
      />
      {note && <span className="text-[10px] text-amber-700 leading-tight">{note}</span>}
      {!showToday && value && !disabled && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className="text-[10px] text-gray-500 hover:text-red-600 text-left px-0 py-0 leading-tight"
          aria-label={`${label}を消す`}
        >
          日付を消す
        </button>
      )}
      {showToday && !value && !disabled && (
        <button
          type="button"
          onClick={() => onChange(today)}
          className="text-[10px] text-blue-500 hover:text-blue-700 text-left px-0 py-0 leading-tight"
          tabIndex={-1}
        >
          今日
        </button>
      )}
    </div>
  );
}
