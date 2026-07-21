import { useState, useEffect, useCallback } from 'react';
import { QUADRANT_LABELS, QUADRANT_COLORS, type TaskWithSteps } from '@shared/types';

interface CompletedListProps {
  onSelectTask: (taskId: string) => void;
}

function CompletedList({ onSelectTask }: CompletedListProps): JSX.Element {
  const [tasks, setTasks] = useState<TaskWithSteps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await window.api.task.getCompleted();
      if (res.success) {
        setTasks(res.data);
      } else {
        setError(res.error || '加载失败');
      }
    } catch {
      setError('无法连接到主进程');
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, []);

  // 监听任务状态变更，自动刷新已完成列表
  useEffect(() => {
    const handler = (): void => { load(); };
    window.electron.on('task:changed', handler);
    return () => { window.electron.off('task:changed', handler); };
  }, [load]);

  if (loading) return <p className="text-gray-400 text-sm text-center mt-8">加载中...</p>;
  if (error) return (
    <div className="text-center mt-8">
      <p className="text-red-400 text-sm mb-2">{error}</p>
      <button onClick={load} className="text-blue-500 text-xs hover:text-blue-400">重试</button>
    </div>
  );

  if (tasks.length === 0) {
    return <p className="text-gray-400 text-sm text-center mt-8">暂无已完成任务</p>;
  }

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <h2 className="text-gray-900 text-lg font-bold mb-3">已完成任务</h2>
      <p className="text-gray-400 text-xs mb-4">共 {tasks.length} 条已完成任务</p>
      <div className="flex flex-col gap-2">
        {tasks.map(task => (
          <div
            key={task.id}
            onClick={() => onSelectTask(task.id)}
            className="bg-white rounded p-3 border border-gray-200 flex items-center justify-between cursor-pointer hover:border-gray-300 hover:shadow-sm transition-all"
          >
            <div>
              <span className="text-sm text-gray-900">{task.title}</span>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] px-1.5 py-0.5 rounded" style={{
                  color: QUADRANT_COLORS[task.quadrant],
                  backgroundColor: QUADRANT_COLORS[task.quadrant] + '20',
                }}>
                  {QUADRANT_LABELS[task.quadrant]}
                </span>
                {task.completed_at && (
                  <span className="text-[10px] text-gray-400">
                    完成于 {task.completed_at.slice(0, 10)}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CompletedList;
