import { useUI } from '../../store/UIStore';
import { LayoutGrid, Calendar, Star, Archive, CheckCircle } from 'lucide-react';

type ViewType = 'quadrant' | 'history' | 'favorites' | 'archives' | 'completed';

interface LeftSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const NAV_ITEMS: { view: ViewType; label: string; Icon: typeof LayoutGrid }[] = [
  { view: 'quadrant', label: '四象限', Icon: LayoutGrid },
  { view: 'history', label: '历史记录', Icon: Calendar },
  { view: 'favorites', label: '收藏夹', Icon: Star },
  { view: 'archives', label: '存档管理', Icon: Archive },
  { view: 'completed', label: '已完成任务', Icon: CheckCircle },
];

function LeftSidebar({ collapsed, onToggle }: LeftSidebarProps): JSX.Element {
  const { activeView, setActiveView } = useUI();

  // 折叠状态：竖向显示图标（hover tooltip 显示全名）
  if (collapsed) {
    return (
      <aside className="w-10 bg-gray-50 flex flex-col shrink-0 border-r border-gray-200">
        <button
          className="h-10 flex items-center justify-center text-gray-500 hover:text-gray-700 hover:bg-gray-200 transition-colors"
          onClick={onToggle}
          title="展开导航"
        >
          »
        </button>
        <nav className="flex-1 flex flex-col">
          {NAV_ITEMS.map(({ view, label, Icon }) => (
            <button
              key={view}
              onClick={() => setActiveView(view)}
              title={label}
              className={`h-10 flex items-center justify-center transition-colors
                ${activeView === view
                  ? 'bg-gray-200 text-gray-900'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'
                }`}
            >
              <Icon size={18} />
            </button>
          ))}
        </nav>
      </aside>
    );
  }

  return (
    <aside className="w-[200px] bg-gray-50 flex flex-col shrink-0 border-r border-gray-200">
      <div className="flex items-center justify-between px-3 py-3 border-b border-gray-200">
        <span className="text-gray-600 text-sm font-medium">导航</span>
        <button
          className="text-gray-400 hover:text-gray-600 text-sm transition-colors"
          onClick={onToggle}
          title="收起导航"
        >
          «
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto p-2 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ view, label, Icon }) => (
          <button
            key={view}
            onClick={() => setActiveView(view)}
            className={`flex items-center gap-2 text-left px-3 py-2 rounded text-sm transition-colors
              ${activeView === view
                ? 'bg-gray-200 text-gray-900'
                : 'text-gray-500 hover:bg-gray-200 hover:text-gray-700'
              }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>
    </aside>
  );
}

export default LeftSidebar;
