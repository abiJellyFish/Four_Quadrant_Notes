import { QUADRANTS, QUADRANT_LABELS, type Quadrant } from '@shared/types';

interface QuadrantSelectProps {
  value: Quadrant;
  onChange: (q: Quadrant) => void;
}

function QuadrantSelect({ value, onChange }: QuadrantSelectProps): JSX.Element {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-gray-400">象限</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value as Quadrant)}
        className="bg-gray-700 text-gray-200 text-sm rounded px-2 py-1.5 border border-gray-600 focus:outline-none focus:border-blue-500"
      >
        {QUADRANTS.map(q => (
          <option key={q} value={q}>{QUADRANT_LABELS[q]}</option>
        ))}
      </select>
    </div>
  );
}

export default QuadrantSelect;
