import type { ReactNode } from 'react';
import { useUI } from '../../store/UIStore';

interface RightPanelProps {
  collapsed: boolean;
  onToggle: () => void;
  children?: ReactNode;
}

function RightPanel({ collapsed, onToggle, children }: RightPanelProps): JSX.Element {
  const { editorMode, setEditorMode } = useUI();

  if (collapsed) {
    return (
      <button
        className="w-10 bg-gray-50 hover:bg-gray-100 text-gray-500 flex items-center justify-center transition-colors shrink-0"
        onClick={onToggle}
        title="展开详情"
      >
        «
      </button>
    );
  }

  return (
    <aside className="w-[320px] bg-gray-50 flex flex-col shrink-0 border-l border-gray-200">
      <div className="flex items-center justify-between px-3 py-3 border-b border-gray-200">
        <span className="text-gray-600 text-sm font-medium">任务详情</span>
        {children && (
          <div className="flex items-center gap-0 text-sm">
            <button
              onClick={() => setEditorMode('view')}
              className={`px-1 py-0.5 rounded transition-colors ${
                editorMode === 'view'
                  ? 'text-gray-900 font-bold'
                  : 'text-gray-400 hover:bg-gray-200 hover:text-gray-600'
              }`}
            >
              查看
            </button>
            <span className="text-gray-300 select-none">|</span>
            <button
              onClick={() => setEditorMode('edit')}
              className={`px-1 py-0.5 rounded transition-colors ${
                editorMode === 'edit'
                  ? 'text-gray-900 font-bold'
                  : 'text-gray-400 hover:bg-gray-200 hover:text-gray-600'
              }`}
            >
              编辑
            </button>
          </div>
        )}
        <button
          className="text-gray-400 hover:text-gray-600 text-sm transition-colors"
          onClick={onToggle}
          title="收起详情"
        >
          »
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {children || (
          <p className="text-gray-400 text-sm text-center mt-8">选择任务以查看详情</p>
        )}
      </div>
    </aside>
  );
}

export default RightPanel;
