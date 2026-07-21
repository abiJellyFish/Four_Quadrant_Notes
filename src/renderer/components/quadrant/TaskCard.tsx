import type { TaskWithSteps } from '@shared/types';

interface TaskCardProps {
  task: TaskWithSteps;
  isSelected: boolean;
  color: string;
  onSelect: () => void;
}

function getTodayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function TaskCard({ task, isSelected, color, onSelect }: TaskCardProps): JSX.Element {
  const totalSteps = task.steps.length;
  const doneSteps = task.steps.filter(s => s.is_checked).length;
  // 使用纯字符串比较避免 JS Date 时区问题
  const todayStr = getTodayStr();
  const isOverdue = task.due_date && task.status === 'todo' && task.due_date < todayStr;

  return (
    <div
      className={`mt-1 p-2 rounded cursor-pointer transition-colors
        ${isSelected ? 'bg-gray-700' : 'bg-gray-400 hover:bg-gray-300'}`}
      style={{ borderLeft: isSelected ? `3px solid ${color}` : '3px solid transparent' }}
      onClick={onSelect}
    >
      {/* 标题行 + 右上角星标 */}
      <div className="flex items-center gap-1.5">
        <span
          className={`text-xs ${task.status === 'done' ? 'text-gray-400 line-through' : 'text-white'} truncate flex-1`}
        >
          {task.title || '未命名任务'}
        </span>
        {/* ★ 收藏星标 — 右上角 */}
        {task.is_favorited && (
          <span className="text-sm text-yellow-400 shrink-0 leading-none">★</span>
        )}
      </div>

      {/* 第二行：日期 + 步骤进度（星标已移走） */}
      <div className="flex items-center gap-2 mt-1">
        {task.due_date && (
          <span className={`text-[10px] ${isOverdue ? 'text-red-400 font-medium' : 'text-gray-300'}`}>
            {task.due_date}
          </span>
        )}
        {totalSteps > 0 && (
          <span className="text-[10px] text-gray-300">
            {doneSteps}/{totalSteps}
          </span>
        )}
      </div>
    </div>
  );
}

export default TaskCard;
