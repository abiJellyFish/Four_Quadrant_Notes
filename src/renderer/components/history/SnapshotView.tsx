import { useState, useEffect } from 'react';
import { QUADRANT_LABELS, type SnapshotPayload, type Quadrant } from '@shared/types';

interface SnapshotViewProps {
  date: string;
}

function SnapshotView({ date }: SnapshotViewProps): JSX.Element {
  const [snapshot, setSnapshot] = useState<SnapshotPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    window.api.snapshot.getByDate(date).then(res => {
      if (res.success && res.data) {
        try {
          setSnapshot(JSON.parse(res.data.snapshot_data));
        } catch {
          setSnapshot(null);
        }
      } else {
        setSnapshot(null);
      }
      setLoading(false);
    }).catch(() => {
      setSnapshot(null);
      setLoading(false);
    });
  }, [date]);

  if (loading) return <p className="text-gray-400 text-sm">加载中...</p>;
  if (!snapshot) return <p className="text-gray-400 text-sm">该日期暂无快照或数据损坏</p>;

  const tasksByQuadrant: Record<Quadrant, typeof snapshot.tasks> = {
    'urgent-important': [],
    'not-urgent-important': [],
    'urgent-not-important': [],
    'not-urgent-not-important': [],
  };
  snapshot.tasks.forEach(t => {
    tasksByQuadrant[t.quadrant]?.push(t);
  });

  return (
    <div>
      <h3 className="text-gray-900 text-sm font-medium mb-3">快照日期：{date}（共 {snapshot.tasks.length} 条任务）</h3>
      {(Object.keys(tasksByQuadrant) as Quadrant[]).map(q => {
        const tasks = tasksByQuadrant[q];
        if (tasks.length === 0) return null;
        return (
          <div key={q} className="mb-3">
            <h4 className="text-xs text-gray-500 mb-1">{QUADRANT_LABELS[q]}</h4>
            {tasks.map(t => (
              <div key={t.id} className="bg-white border border-gray-200 rounded p-2 mb-1 text-xs">
                <span className={t.status === 'done' ? 'text-gray-400 line-through' : 'text-gray-900'}>
                  {t.title}
                </span>
                {t.steps.length > 0 && (
                  <span className="text-gray-400 ml-2">
                    ({t.steps.filter(s => s.is_checked).length}/{t.steps.length})
                  </span>
                )}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export default SnapshotView;
