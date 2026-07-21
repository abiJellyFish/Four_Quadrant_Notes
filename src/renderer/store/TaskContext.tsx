import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { TasksByQuadrant, Quadrant, TaskWithSteps, TaskChangedEvent } from '@shared/types';
import { useUI } from './UIStore';

interface TaskState {
  tasks: TasksByQuadrant;
  loadTasks: () => Promise<void>;
  createTask: (quadrant: Quadrant) => Promise<string | null>;
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
}

const TaskContext = createContext<TaskState | null>(null);

function emptyTasks(): TasksByQuadrant {
  return {
    'urgent-important': [],
    'not-urgent-important': [],
    'urgent-not-important': [],
    'not-urgent-not-important': [],
  };
}

export function TaskProvider({ children }: { children: ReactNode }): JSX.Element {
  const [tasks, setTasks] = useState<TasksByQuadrant>(emptyTasks);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const { showToast } = useUI();

  const loadTasks = useCallback(async (): Promise<void> => {
    const res = await window.api.task.getAll();
    if (res.success) {
      setTasks(res.data as TasksByQuadrant);
    } else {
      showToast('error', res.error || '加载任务失败');
    }
  }, [showToast]);

  const createTask = useCallback(async (quadrant: Quadrant): Promise<string | null> => {
    const res = await window.api.task.create({ title: '新任务', quadrant });
    if (res.success) {
      await loadTasks();
      setSelectedTaskId(res.data.id);
      return res.data.id;
    } else {
      showToast('error', res.error || '创建任务失败');
      return null;
    }
  }, [loadTasks, showToast]);

  // 初始化加载
  useEffect(() => { loadTasks(); }, [loadTasks]);

  // 监听推送事件：任务变更时刷新列表
  useEffect(() => {
    const handler = (data: TaskChangedEvent): void => {
      loadTasks();
      // 如果当前选中的任务被删除，清空选中
      if (data.action === 'deleted' && data.taskId === selectedTaskId) {
        setSelectedTaskId(null);
      }
    };
    window.electron.on('task:changed', handler);
    return () => { window.electron.off('task:changed', handler); };
  }, [loadTasks, selectedTaskId]);

  return (
    <TaskContext.Provider value={{ tasks, loadTasks, createTask, selectedTaskId, setSelectedTaskId }}>
      {children}
    </TaskContext.Provider>
  );
}

export function useTasks(): TaskState {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error('useTasks must be used within TaskProvider');
  return ctx;
}
