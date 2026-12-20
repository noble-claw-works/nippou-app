import { ChevronDown } from 'lucide-react';
import { DateInput } from '../common/DateInput';
import type { TimeBlock } from '../../types';
import type { BlockModalState } from './BlockModal';

interface VisitResultSectionProps {
  block: Partial<TimeBlock>;
  open: boolean;
  onToggle: () => void;
  onChange: (updater: (prev: BlockModalState) => BlockModalState) => void;
}

export function VisitResultSection({ block, open, onToggle, onChange }: VisitResultSectionProps) {
  return (
    <div className="border border-blue-100 rounded-xl bg-blue-50/40">
      <button
        type="button"
        onClick={() => onToggle()}
        className="w-full flex items-center gap-2 p-3 hover:bg-blue-100/30 transition-colors"
      >
        <ChevronDown className={`w-4 h-4 text-blue-700 transition-transform ${
          open ? '' : '-rotate-90'
        }`} />
        <p className="text-xs font-semibold text-blue-700">🤝 訪問結果</p>
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-3 border-t border-blue-100">
          {/* Collected */}
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={block.collected ?? false}
              onChange={e => onChange(s => ({ ...s, block: { ...s.block, collected: e.target.checked } }))}
              className="rounded border-gray-300 text-blue-600"
            />
            <span>✅ 集金済み</span>
          </label>

          {/* Next appointment */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">次回アポイント日</label>
            <DateInput
                                  value={block.nextAppointment ?? ''}
              onChange={e => onChange(s => ({
                ...s,
                block: { ...s.block, nextAppointment: e.target.value || undefined },
              }))}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          {/* Proposal */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">提案内容</label>
            <input
              type="text"
              value={block.proposal ?? ''}
              onChange={e => onChange(s => ({
                ...s,
                block: { ...s.block, proposal: e.target.value || undefined },
              }))}
              placeholder="提案した内容を入力"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          {/* Result memo */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">対応結果メモ</label>
            <textarea
              value={block.result ?? ''}
              onChange={e => onChange(s => ({
                ...s,
                block: { ...s.block, result: e.target.value || undefined },
              }))}
              rows={2}
              placeholder="対応の結果・状況を記録"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}
