import type { ReactNode } from 'react';

interface RightPanelProps {
  collapsed: boolean;
  onToggle: () => void;
  children?: ReactNode;
}

function RightPanel({ collapsed, onToggle, children }: RightPanelProps): JSX.Element {
  if (collapsed) {
    return (
      <button
        className="w-10 bg-gray-800 hover:bg-gray-700 text-gray-400 flex items-center justify-center transition-colors shrink-0"
        onClick={onToggle}
        title="展开详情"
      >
        «
      </button>
    );
  }

  return (
    <aside className="w-[320px] bg-gray-800 flex flex-col shrink-0 border-l border-gray-700">
      <div className="flex items-center justify-between px-3 py-3 border-b border-gray-700">
        <span className="text-gray-300 text-sm font-medium">任务详情</span>
        <button
          className="text-gray-400 hover:text-gray-200 text-sm transition-colors"
          onClick={onToggle}
          title="收起详情"
        >
          »
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {children || (
          <p className="text-gray-500 text-sm text-center mt-8">选择任务以查看详情</p>
        )}
      </div>
    </aside>
  );
}

export default RightPanel;
