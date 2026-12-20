import { MILESTONE_ITEMS } from '../../pages/opportunityReport/constants';
import type { BlockModalState, ReachedMilestoneChecks } from './BlockModal';

interface MilestoneChecksProps {
  reachedChecks: ReachedMilestoneChecks;
  onChange: (updater: (prev: BlockModalState) => BlockModalState) => void;
}

export function MilestoneChecks({ reachedChecks, onChange }: MilestoneChecksProps) {
  return (
    <fieldset className="mt-3 rounded-lg border border-gray-200 px-3 py-2" data-testid="block-milestone-checks">
      <legend className="px-1 text-xs font-medium text-gray-600">この活動で到達した節目</legend>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
        {MILESTONE_ITEMS.map(item => (
          <label key={item.key} className="flex min-h-[32px] items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={!!reachedChecks[item.key]}
              onChange={() => onChange(s => ({
                ...s,
                reachedMilestones: { ...reachedChecks, [item.key]: !reachedChecks[item.key] },
              }))}
              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            {item.label}
          </label>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-gray-500">チェックした節目は日報の日付で案件に記録され、ステージが先へ進みます</p>
    </fieldset>
  );
}
