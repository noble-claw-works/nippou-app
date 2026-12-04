// 「日報自動連携」の案内ブロック（ページ版・モーダル版共通）
export function ReportAutoSyncNote({ reportDate }: { reportDate: string }) {
  return (
    <div className="bg-blue-50 rounded-xl border border-blue-100 px-4 py-3 text-sm text-blue-700">
      <p className="font-medium mb-0.5">📋 日報自動連携</p>
      <p className="text-blue-600 text-xs leading-relaxed">
        保存すると「{reportDate}
        」の日報に活動ブロックが自動追加されます。
        あわせて、チェックした局面・確度・次アクション・次回アポ日・不備メモが案件に反映され、
        ステージが先へ進んだ場合は案件のステージ履歴とタスクにも記録されます。
      </p>
    </div>
  );
}
