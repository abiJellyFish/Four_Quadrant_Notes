import { useState, useEffect } from 'react';
import ArchiveView from './ArchiveView';
import type { ArchiveSummary } from '@shared/types';

function ArchiveList(): JSX.Element {
  const [archives, setArchives] = useState<ArchiveSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const res = await window.api.archive.getAll();
      if (res.success) {
        setArchives(res.data);
      } else {
        setError(res.error || '加载存档失败');
      }
    } catch {
      setError('无法连接到主进程');
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (): Promise<void> => {
    if (!newName.trim()) return;
    setCreateError(null);
    try {
      const res = await window.api.archive.create({ name: newName.trim(), description: newDesc.trim() });
      if (res.success) {
        setNewName('');
        setNewDesc('');
        setShowCreate(false);
        load();
      } else {
        setCreateError(res.error || '创建存档失败');
      }
    } catch {
      setCreateError('无法连接到主进程');
    }
  };

  const handleDelete = async (id: string): Promise<void> => {
    const res = await window.api.archive.delete(id);
    if (res.success) {
      if (selectedId === id) setSelectedId(null);
      load();
    }
  };

  if (loading) return <p className="text-gray-400 text-sm text-center mt-8">加载中...</p>;
  if (error) return (
    <div className="text-center mt-8">
      <p className="text-red-400 text-sm mb-2">{error}</p>
      <button onClick={load} className="text-blue-500 text-xs hover:text-blue-400">重试</button>
    </div>
  );

  return (
    <div className="flex-1 flex overflow-hidden">
      <div className="w-[220px] bg-gray-50 border-r border-gray-200 overflow-y-auto p-3 shrink-0 flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-gray-900 text-lg font-bold">存档管理</h2>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="text-sm text-blue-500 hover:text-blue-400"
          >
            + 新建
          </button>
        </div>

        {showCreate && (
          <div className="mb-3 p-2 bg-gray-100 rounded flex flex-col gap-2">
            <p className="text-xs text-gray-500">创建当前任务页面存档</p>
            <input
              type="text"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="存档名称"
              className="bg-white text-sm text-gray-900 rounded px-2 py-1 border border-gray-300 focus:outline-none"
            />
            <input
              type="text"
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
              placeholder="描述（可选）"
              className="bg-white text-sm text-gray-900 rounded px-2 py-1 border border-gray-300 focus:outline-none"
            />
            <div className="flex gap-2">
              <button onClick={handleCreate} className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-500">保存</button>
              <button onClick={() => { setShowCreate(false); setCreateError(null); }} className="text-xs text-gray-500 hover:text-gray-700">取消</button>
            </div>
            {createError && (
              <p className="text-red-500 text-xs">{createError}</p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-1">
          {archives.map(a => (
            <div key={a.id} className="flex items-center">
              <button
                onClick={() => setSelectedId(a.id)}
                className={`flex-1 text-left px-2 py-1.5 rounded text-sm transition-colors truncate
                  ${selectedId === a.id ? 'bg-blue-100 text-blue-700' : 'text-gray-600 hover:bg-gray-200'}`}
              >
                {a.name}
              </button>
              <button
                onClick={() => handleDelete(a.id)}
                className="text-gray-400 hover:text-red-500 text-sm px-1 shrink-0"
                title="删除存档"
              >
                ×
              </button>
            </div>
          ))}
          {archives.length === 0 && (
            <p className="text-gray-400 text-xs text-center mt-4">暂无存档</p>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {selectedId ? (
          <ArchiveView archiveId={selectedId} />
        ) : (
          <p className="text-gray-400 text-sm text-center mt-8">选择一个存档查看详情</p>
        )}
      </div>
    </div>
  );
}

export default ArchiveList;
