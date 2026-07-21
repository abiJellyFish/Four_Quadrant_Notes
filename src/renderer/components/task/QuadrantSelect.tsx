import { QUADRANTS, QUADRANT_LABELS, type Quadrant } from '@shared/types';

interface QuadrantSelectProps {
  value: Quadrant;
  onChange: (q: Quadrant) => void;
  onFocus?: () => void;
  disabled?: boolean;
}

function QuadrantSelect({ value, onChange, onFocus, disabled = false }: QuadrantSelectProps): JSX.Element {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs text-gray-500">象限</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value as Quadrant)}
        onFocus={onFocus}
        disabled={disabled}
        className={`bg-white text-gray-900 text-sm rounded px-2 py-1.5 border border-gray-300 focus:outline-none focus:border-blue-500 ${disabled ? 'cursor-default opacity-70' : ''}`}
      >
        {QUADRANTS.map(q => (
          <option key={q} value={q}>{QUADRANT_LABELS[q]}</option>
        ))}
      </select>
    </div>
  );
}

export default QuadrantSelect;
