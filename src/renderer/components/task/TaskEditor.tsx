import { useState, useEffect, useRef, useCallback } from 'react';
import QuadrantSelect from './QuadrantSelect';
import StepList from './StepList';
import type { TaskWithSteps, Quadrant } from '@shared/types';
import { useUI } from '../../store/UIStore';

interface TaskEditorProps {
  taskId: string;
  onClose: () => void;
}

/**
 * Optimistic debounced save hook.
 * Returns [localValue, setValue] where setValue updates local state immediately
 * and schedules a debounced IPC save. On failure, shows toast and rolls back.
 */
function useDebouncedSave(
  initialValue: string,
  saveFn: (value: string) => Promise<boolean>,
  showToast: (type: 'success' | 'error', message: string) => void,
  errorMsg: string,
): [string, (value: string) => void] {
  const [value, setValue] = useState(initialValue);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedValueRef = useRef(initialValue);
  const pendingValueRef = useRef<string | null>(null);

  // Sync when initialValue changes externally (e.g. task reload)
  useEffect(() => {
    setValue(initialValue);
    savedValueRef.current = initialValue;
    pendingValueRef.current = null;
  }, [initialValue]);

  const setAndSave = useCallback((newValue: string) => {
    setValue(newValue); // optimistic local update
    const previousValue = savedValueRef.current;
    pendingValueRef.current = newValue;

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      pendingValueRef.current = null;
      const ok = await saveFn(newValue);
      if (ok) {
        savedValueRef.current = newValue;
      } else {
        showToast('error', errorMsg);
        setValue(previousValue); // rollback on failure
      }
    }, 400);
  }, [saveFn, showToast, errorMsg]);

  // Flush pending save on unmount to avoid losing the last keystrokes
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      // Fire pending save immediately on unmount (fire-and-forget)
      const pending = pendingValueRef.current;
      if (pending !== null && pending !== savedValueRef.current) {
        saveFn(pending);
        pendingValueRef.current = null;
      }
    };
  }, [saveFn]);

  return [value, setAndSave];
}

function TaskEditor({ taskId, onClose }: TaskEditorProps): JSX.Element {
  const [task, setTask] = useState<TaskWithSteps | null>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useUI();

  const loadTask = useCallback(async (): Promise<void> => {
    setLoading(true);
    const res = await window.api.task.getById(taskId);
    if (res.success) {
      setTask(res.data);
    } else {
      showToast('error', res.error || '加载任务失败');
    }
    setLoading(false);
  }, [taskId, showToast]);

  useEffect(() => { loadTask(); }, [loadTask]);

  // --- Debounced text field saves ---

  const saveTitle = useCallback(async (title: string): Promise<boolean> => {
    const res = await window.api.task.update({ id: taskId, title });
    if (res.success) {
      setTask(prev => prev ? { ...prev, title, updated_at: res.data.updated_at } : null);
      return true;
    }
    return false;
  }, [taskId]);

  const saveDescription = useCallback(async (description: string): Promise<boolean> => {
    const res = await window.api.task.update({ id: taskId, description });
    if (res.success) {
      setTask(prev => prev ? { ...prev, description } : null);
      return true;
    }
    return false;
  }, [taskId]);

  const saveExperience = useCallback(async (experience: string): Promise<boolean> => {
    const res = await window.api.task.update({ id: taskId, experience });
    if (res.success) {
      setTask(prev => prev ? { ...prev, experience } : null);
      return true;
    }
    return false;
  }, [taskId]);

  const [title, setTitle] = useDebouncedSave(
    task?.title ?? '', saveTitle, showToast, '标题更新失败',
  );
  const [description, setDescription] = useDebouncedSave(
    task?.description ?? '', saveDescription, showToast, '描述更新失败',
  );
  const [experience, setExperience] = useDebouncedSave(
    task?.experience ?? '', saveExperience, showToast, '经验笔记更新失败',
  );

  // --- Immediate (non-debounced) handlers ---

  const handleDueDateChange = async (due_date: string | null): Promise<void> => {
    const res = await window.api.task.update({ id: taskId, due_date });
    if (res.success) setTask(prev => prev ? { ...prev, due_date } : null);
    else showToast('error', res.error || '更新失败');
  };

  const handleQuadrantChange = async (quadrant: Quadrant): Promise<void> => {
    const res = await window.api.task.changeQuadrant(taskId, quadrant);
    if (res.success && task) setTask({ ...task, quadrant, ...res.data });
    else showToast('error', res.error || '切换象限失败');
  };

  const handleToggleStatus = async (): Promise<void> => {
    const res = await window.api.task.toggleStatus(taskId);
    if (res.success) {
      setTask(prev => prev ? {
        ...prev,
        status: res.data.status as 'todo' | 'done',
        completed_at: res.data.completed_at,
      } : null);
    } else showToast('error', res.error || '操作失败');
  };

  const handleToggleFavorite = async (): Promise<void> => {
    const res = await window.api.task.toggleFavorite(taskId);
    if (res.success) {
      setTask(prev => prev ? { ...prev, is_favorited: res.data.is_favorited } : null);
    } else showToast('error', res.error || '操作失败');
  };

  const handleDeleteTask = async (): Promise<void> => {
    const res = await window.api.task.delete(taskId);
    if (res.success) {
      showToast('success', '任务已删除');
      onClose();
    } else showToast('error', res.error || '删除失败');
  };

  // --- Step handlers with error toasts ---

  const handleStepToggle = async (stepId: string): Promise<void> => {
    const res = await window.api.step.toggle(stepId);
    if (res.success && task) {
      setTask({
        ...task,
        steps: task.steps.map(s => s.id === stepId ? { ...s, is_checked: res.data.is_checked } : s),
      });
    } else if (!res.success) {
      showToast('error', res.error || '步骤操作失败');
    }
  };

  const handleStepContentChange = async (stepId: string, content: string): Promise<void> => {
    // Optimistic local update for step content
    if (task) {
      setTask({
        ...task,
        steps: task.steps.map(s => s.id === stepId ? { ...s, content } : s),
      });
    }
    const res = await window.api.step.update({ id: stepId, content });
    if (!res.success && task) {
      showToast('error', res.error || '步骤更新失败');
      // Rollback on failure
      setTask(prev => prev ? {
        ...prev,
        steps: prev.steps.map(s => s.id === stepId ? { ...s, content: task.steps.find(st => st.id === stepId)?.content ?? content } : s),
      } : null);
    }
  };

  const handleStepDelete = async (stepId: string): Promise<void> => {
    const res = await window.api.step.delete(stepId);
    if (res.success && task) {
      setTask({ ...task, steps: task.steps.filter(s => s.id !== stepId) });
    } else if (!res.success) {
      showToast('error', res.error || '步骤删除失败');
    }
  };

  const handleStepAdd = async (content: string): Promise<void> => {
    const res = await window.api.step.create({ task_id: taskId, content });
    if (res.success && task) {
      setTask({ ...task, steps: [...task.steps, res.data] });
    } else {
      showToast('error', res.error || '步骤添加失败');
    }
  };

  if (loading) return <p className="text-gray-500 text-sm text-center mt-8">加载中...</p>;
  if (!task) return <p className="text-gray-500 text-sm text-center mt-8">任务不存在</p>;

  return (
    <div className="flex flex-col gap-4">
      {/* 标题 */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="flex-1 bg-transparent text-lg font-bold text-gray-100 border-b border-gray-700 focus:border-blue-500 focus:outline-none pb-1"
          placeholder="任务标题"
        />
        <button
          onClick={handleToggleFavorite}
          className={`text-lg shrink-0 ${task.is_favorited ? 'text-yellow-500' : 'text-gray-600 hover:text-yellow-500'}`}
          title={task.is_favorited ? '取消收藏' : '收藏'}
        >
          ★
        </button>
      </div>

      {/* 状态切换 */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleToggleStatus}
          className={`text-xs px-3 py-1 rounded transition-colors ${
            task.status === 'done'
              ? 'bg-green-900 text-green-300 border border-green-700'
              : 'bg-gray-700 text-gray-300 border border-gray-600 hover:bg-gray-600'
          }`}
        >
          {task.status === 'done' ? '已完成' : 'TODO'}
        </button>
        <button
          onClick={handleDeleteTask}
          className="text-xs px-3 py-1 rounded bg-gray-700 text-red-400 border border-gray-600 hover:bg-red-900 hover:text-red-300 transition-colors ml-auto"
        >
          删除任务
        </button>
      </div>

      {/* 描述 */}
      <div className="flex flex-col gap-1">
        <label className="text-xs text-gray-400">描述</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          className="bg-gray-700 text-sm text-gray-200 rounded px-2 py-1.5 border border-gray-600 focus:outline-none focus:border-blue-500 resize-none h-16"
          placeholder="任务描述..."
        />
      </div>

      {/* 象限 + 日期 */}
      <div className="grid grid-cols-2 gap-2">
        <QuadrantSelect value={task.quadrant} onChange={handleQuadrantChange} />
        <div className="flex flex-col gap-1">
          <label className="text-xs text-gray-400">截止日期</label>
          <input
            type="date"
            value={task.due_date || ''}
            onChange={e => handleDueDateChange(e.target.value || null)}
            className="bg-gray-700 text-gray-200 text-sm rounded px-2 py-1.5 border border-gray-600 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* 步骤清单 */}
      <StepList
        steps={task.steps}
        onToggle={handleStepToggle}
        onContentChange={handleStepContentChange}
        onDelete={handleStepDelete}
        onAdd={handleStepAdd}
      />

      {/* 经验笔记 */}
      <div className="flex flex-col gap-1">
        <label className="text-xs text-gray-400">经验笔记</label>
        <textarea
          value={experience}
          onChange={e => setExperience(e.target.value)}
          className="bg-gray-700 text-sm text-gray-200 rounded px-2 py-1.5 border border-gray-600 focus:outline-none focus:border-blue-500 resize-none h-24"
          placeholder="记录经验、教训、备忘..."
        />
      </div>
    </div>
  );
}

export default TaskEditor;
