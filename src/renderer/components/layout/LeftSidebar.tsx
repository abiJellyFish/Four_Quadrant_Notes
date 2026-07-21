interface LeftSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

function LeftSidebar({ collapsed, onToggle }: LeftSidebarProps): JSX.Element {
  if (collapsed) {
    return (
      <button
        className="w-10 bg-gray-800 hover:bg-gray-700 text-gray-400 flex items-center justify-center transition-colors shrink-0"
        onClick={onToggle}
        title="展开导航"
      >
        »
      </button>
    );
  }

  return (
    <aside className="w-[200px] bg-gray-800 flex flex-col shrink-0 border-r border-gray-700">
      <div className="flex items-center justify-between px-3 py-3 border-b border-gray-700">
        <span className="text-gray-300 text-sm font-medium">导航</span>
        <button
          className="text-gray-400 hover:text-gray-200 text-sm transition-colors"
          onClick={onToggle}
          title="收起导航"
        >
          «
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        {/* 导航项占位，后续填充 */}
        <div className="text-gray-500 text-xs px-2 py-2">导航项将在后续任务实现</div>
      </nav>
    </aside>
  );
}

export default LeftSidebar;
