import type { Quadrant, TaskWithSteps } from '@shared/types';
import TaskCard from './TaskCard';

interface QuadrantColumnProps {
  quadrant: Quadrant;
  label: string;
  color: string;
  tasks: TaskWithSteps[];
  selectedTaskId: string | null;
  onSelectTask: (id: string) => void;
  onCreateTask: () => void;
}

function QuadrantColumn({
  quadrant: _quadrant,
  label,
  color,
  tasks,
  selectedTaskId,
  onSelectTask,
  onCreateTask,
}: QuadrantColumnProps): JSX.Element {
  return (
    <div className="flex flex-col bg-gray-900 min-h-0">
      {/* 象限标题栏 */}
      <div
        className="flex items-center justify-between px-3 py-2 shrink-0"
        style={{ borderBottom: `2px solid ${color}` }}
      >
        <h2 className="text-sm font-bold" style={{ color }}>
          {label}
        </h2>
        <span className="text-xs text-gray-500">{tasks.length}</span>
      </div>

      {/* 新建按钮 */}
      <button
        className="mx-2 mt-2 py-1 px-2 text-xs text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors shrink-0"
        onClick={onCreateTask}
      >
        + 新建任务
      </button>

      {/* 任务列表 */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 mt-1">
        {tasks.length === 0 ? (
          <p className="text-gray-600 text-xs text-center mt-8">暂无任务</p>
        ) : (
          tasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              isSelected={selectedTaskId === task.id}
              color={color}
              onSelect={() => onSelectTask(task.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default QuadrantColumn;
