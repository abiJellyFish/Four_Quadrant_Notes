import { useState } from 'react';
import StepItem from './StepItem';
import type { TaskStep } from '@shared/types';

interface StepListProps {
  steps: TaskStep[];
  onToggle: (stepId: string) => void;
  onContentChange: (stepId: string, content: string) => void;
  onDelete: (stepId: string) => void;
  onAdd: (content: string) => void;
  readonly?: boolean;
}

function StepList({ steps, onToggle, onContentChange, onDelete, onAdd, readonly = false }: StepListProps): JSX.Element {
  const [newContent, setNewContent] = useState('');
  const doneCount = steps.filter(s => s.is_checked).length;

  const handleAdd = (): void => {
    if (newContent.trim()) {
      onAdd(newContent.trim());
      setNewContent('');
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <label className="text-xs text-gray-500">
          步骤清单 ({doneCount}/{steps.length})
        </label>
      </div>

      {steps.map(step => (
        <StepItem
          key={step.id}
          step={step}
          onToggle={() => onToggle(step.id)}
          onContentChange={content => onContentChange(step.id, content)}
          onDelete={() => onDelete(step.id)}
          readonly={readonly}
        />
      ))}

      {!readonly && (
        <div className="flex items-center gap-2 mt-1">
          <input
            type="text"
            value={newContent}
            onChange={e => setNewContent(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleAdd(); }}
            placeholder="添加步骤..."
            className="flex-1 bg-white text-sm text-gray-900 rounded px-2 py-1 border border-gray-300 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={handleAdd}
            disabled={!newContent.trim()}
            className="text-xs text-blue-500 hover:text-blue-600 disabled:text-gray-400 shrink-0"
          >
            添加
          </button>
        </div>
      )}
    </div>
  );
}

export default StepList;
