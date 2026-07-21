import { useState, useEffect } from 'react';
import { QUADRANT_LABELS, type SnapshotPayload, type Quadrant } from '@shared/types';

interface ArchiveViewProps {
  archiveId: string;
}

function ArchiveView({ archiveId }: ArchiveViewProps): JSX.Element {
  const [name, setName] = useState('');
  const [snapshot, setSnapshot] = useState<SnapshotPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    window.api.archive.getById(archiveId).then(res => {
      if (res.success) {
        setName(res.data.name);
        try {
          setSnapshot(JSON.parse(res.data.snapshot_data));
        } catch {
          setSnapshot(null);
        }
      }
      setLoading(false);
    }).catch(() => {
      setSnapshot(null);
      setLoading(false);
    });
  }, [archiveId]);

  if (loading) return <p className="text-gray-400 text-sm">加载中...</p>;
  if (!snapshot) return <p className="text-gray-400 text-sm">存档不存在或数据损坏</p>;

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
      <h3 className="text-gray-900 text-lg font-bold mb-1">{name}</h3>
      <p className="text-gray-400 text-xs mb-4">共 {snapshot.tasks.length} 条任务</p>
      {(Object.keys(tasksByQuadrant) as Quadrant[]).map(q => {
        const tasks = tasksByQuadrant[q];
        if (tasks.length === 0) return null;
        return (
          <div key={q} className="mb-3">
            <h4 className="text-xs text-gray-500 mb-1">{QUADRANT_LABELS[q]} ({tasks.length})</h4>
            {tasks.map(t => (
              <div key={t.id} className="bg-white border border-gray-200 rounded p-2 mb-1 text-xs flex items-center justify-between">
                <span className={t.status === 'done' ? 'text-gray-400 line-through' : 'text-gray-900'}>
                  {t.title}
                </span>
                {t.is_favorited && <span className="text-yellow-500 text-[10px]">★</span>}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export default ArchiveView;
