import type { TaskStep } from '@shared/types';

interface StepItemProps {
  step: TaskStep;
  onToggle: () => void;
  onContentChange: (content: string) => void;
  onDelete: () => void;
  readonly?: boolean;
}

function StepItem({ step, onToggle, onContentChange, onDelete, readonly = false }: StepItemProps): JSX.Element {
  return (
    <div className="flex items-center gap-2 py-1 group">
      <input
        type="checkbox"
        checked={step.is_checked}
        onChange={onToggle}
        className="w-4 h-4 accent-blue-500 shrink-0"
      />
      {readonly ? (
        <span className={`flex-1 text-sm pb-0.5 ${step.is_checked ? 'text-gray-400' : 'text-gray-900'}`}>
          {step.content}
        </span>
      ) : (
        <>
          <input
            type="text"
            value={step.content}
            onChange={e => onContentChange(e.target.value)}
            className="flex-1 bg-transparent text-sm text-gray-900 border-b border-gray-300 focus:border-blue-500 focus:outline-none pb-0.5"
            placeholder="步骤内容..."
          />
          <button
            onClick={onDelete}
            className="text-gray-600 hover:text-red-400 text-sm opacity-0 group-hover:opacity-100 transition-opacity"
            title="删除步骤"
          >
            ×
          </button>
        </>
      )}
    </div>
  );
}

export default StepItem;
