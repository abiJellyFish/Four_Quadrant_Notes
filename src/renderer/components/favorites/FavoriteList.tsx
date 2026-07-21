import { useState, useEffect } from 'react';
import { QUADRANT_LABELS, type Task, type Quadrant } from '@shared/types';

const QUADRANT_COLORS: Record<Quadrant, string> = {
  'urgent-important': '#EF4444',
  'not-urgent-important': '#3B82F6',
  'urgent-not-important': '#F97316',
  'not-urgent-not-important': '#6B7280',
};

interface FavoriteListProps {
  onSelectTask: (id: string) => void;
  onViewChange: (view: 'quadrant') => void;
}

function FavoriteList({ onSelectTask, onViewChange }: FavoriteListProps): JSX.Element {
  const [favorites, setFavorites] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await window.api.task.getFavorites();
      if (res.success) {
        setFavorites(res.data);
      } else {
        setError(res.error || '加载收藏失败');
      }
    } catch {
      setError('无法连接到主进程');
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleUnfavorite = async (id: string): Promise<void> => {
    try {
      const res = await window.api.task.toggleFavorite(id);
      if (res.success) {
        setFavorites(prev => prev.filter(t => t.id !== id));
      }
    } catch {
      // toggle 失败静默处理，用户可重试
    }
  };

  if (loading) return <p className="text-gray-500 text-sm text-center mt-8">加载中...</p>;
  if (error) return (
    <div className="text-center mt-8">
      <p className="text-red-400 text-sm mb-2">{error}</p>
      <button onClick={load} className="text-blue-400 text-xs hover:text-blue-300">重试</button>
    </div>
  );

  if (favorites.length === 0) {
    return <p className="text-gray-500 text-sm text-center mt-8">暂无收藏任务</p>;
  }

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <h2 className="text-gray-200 text-lg font-bold mb-3">收藏夹</h2>
      <div className="flex flex-col gap-2">
        {favorites.map(task => (
          <div
            key={task.id}
            className="bg-gray-800 rounded p-3 border border-gray-700 hover:border-gray-600 transition-colors"
          >
            <div className="flex items-center justify-between">
              <div>
                <button
                  onClick={() => { onSelectTask(task.id); onViewChange('quadrant'); }}
                  className="text-sm text-gray-200 hover:text-white text-left"
                >
                  {task.title}
                </button>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] px-1.5 py-0.5 rounded" style={{
                    color: QUADRANT_COLORS[task.quadrant],
                    backgroundColor: QUADRANT_COLORS[task.quadrant] + '20',
                  }}>
                    {QUADRANT_LABELS[task.quadrant]}
                  </span>
                  {task.due_date && (
                    <span className="text-[10px] text-gray-500">{task.due_date}</span>
                  )}
                  <span className={`text-[10px] ${task.status === 'done' ? 'text-green-400' : 'text-gray-500'}`}>
                    {task.status === 'done' ? '已完成' : 'TODO'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => handleUnfavorite(task.id)}
                className="text-yellow-500 hover:text-yellow-400 text-sm shrink-0"
                title="取消收藏"
              >
                ★
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default FavoriteList;
