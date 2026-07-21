import { ipcMain, BrowserWindow } from 'electron';
import { taskRepo } from '../db/task.repo';
import { stepRepo } from '../db/step.repo';
import type { CreateTaskInput, UpdateTaskInput, ChangeQuadrantInput, ReorderInput, TaskChangedEvent, Quadrant, TaskWithSteps } from '@shared/types';
import { QUADRANTS } from '@shared/types';

function sendToRenderer(window: BrowserWindow | null, channel: string, data: unknown): void {
  if (window && !window.isDestroyed()) {
    window.webContents.send(channel, data);
  }
}

/** 为单个任务附加步骤，返回 TaskWithSteps */
function attachSteps(task: NonNullable<ReturnType<typeof taskRepo.getById>>): TaskWithSteps {
  const steps = stepRepo.getByTaskId(task.id);
  return { ...task, steps };
}

export function registerTaskIpc(getWindow: () => BrowserWindow | null): void {
  ipcMain.handle('task:create', (_event, input: CreateTaskInput) => {
    try {
      if (!input.title || input.title.trim() === '') {
        return { success: false, error: '标题不能为空' };
      }

      const task = taskRepo.create(input);
      const win = getWindow();
      sendToRenderer(win, 'task:changed', {
        action: 'created',
        taskId: task.id,
        quadrant: task.quadrant,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      } as TaskChangedEvent);
      return { success: true, data: task };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('task:update', (_event, input: UpdateTaskInput) => {
    try {
      if (!input.id) return { success: false, error: '任务ID不能为空' };
      if (input.title !== undefined && input.title.trim() === '') {
        return { success: false, error: '标题不能为空' };
      }
      const task = taskRepo.update(input);
      if (!task) return { success: false, error: '任务不存在' };
      sendToRenderer(getWindow(), 'task:changed', {
        action: 'updated',
        taskId: task.id,
        quadrant: task.quadrant,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      } as TaskChangedEvent);
      return { success: true, data: task };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('task:delete', (_event, id: string) => {
    try {
      if (!id) return { success: false, error: '任务ID不能为空' };
      // 删除前获取象限信息用于推送
      const task = taskRepo.getById(id);
      const quadrant = task?.quadrant || 'not-urgent-not-important' as Quadrant;
      const deleted = taskRepo.delete(id);
      if (!deleted) return { success: false, error: '任务不存在' };
      sendToRenderer(getWindow(), 'task:changed', {
        action: 'deleted',
        taskId: id,
        quadrant,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      } as TaskChangedEvent);
      return { success: true };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('task:getAll', () => {
    try {
      const grouped = taskRepo.getAllTodo();
      const data: Record<string, TaskWithSteps[]> = {};
      for (const q of QUADRANTS) {
        data[q] = grouped[q].map(attachSteps);
      }
      return { success: true, data };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库读取失败' };
    }
  });

  ipcMain.handle('task:getById', (_event, id: string) => {
    try {
      if (!id) return { success: false, error: '任务ID不能为空' };
      const task = taskRepo.getById(id);
      if (!task) return { success: false, error: '任务不存在' };
      return { success: true, data: attachSteps(task) };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('task:getByQuadrant', (_event, quadrant: string) => {
    try {
      const tasks = taskRepo.getByQuadrant(quadrant as Quadrant);
      return { success: true, data: tasks.map(attachSteps) };
    } catch (e) {
      return { success: false, error: (e as Error).message || '无效的象限标识' };
    }
  });

  ipcMain.handle('task:getCompleted', () => {
    try {
      const tasks = taskRepo.getCompleted();
      return { success: true, data: tasks.map(attachSteps) };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库读取失败' };
    }
  });

  ipcMain.handle('task:getFavorites', () => {
    try {
      return { success: true, data: taskRepo.getFavorites() };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库读取失败' };
    }
  });

  ipcMain.handle('task:toggleFavorite', (_event, id: string) => {
    try {
      if (!id) return { success: false, error: '任务ID不能为空' };
      const result = taskRepo.toggleFavorite(id);
      if (!result) return { success: false, error: '任务不存在' };
      const task = taskRepo.getById(id);
      if (task) {
        sendToRenderer(getWindow(), 'task:changed', {
          action: 'favoriteToggled',
          taskId: id,
          quadrant: task.quadrant,
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        } as TaskChangedEvent);
      }
      return { success: true, data: result };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('task:toggleStatus', (_event, id: string) => {
    try {
      if (!id) return { success: false, error: '任务ID不能为空' };
      const result = taskRepo.toggleStatus(id);
      if (!result) return { success: false, error: '任务不存在' };
      const task = taskRepo.getById(id);
      if (task) {
        sendToRenderer(getWindow(), 'task:changed', {
          action: 'statusToggled',
          taskId: id,
          quadrant: task.quadrant,
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        } as TaskChangedEvent);
      }
      return { success: true, data: result };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('task:changeQuadrant', (_event, input: ChangeQuadrantInput) => {
    try {
      if (!input.id) return { success: false, error: '任务ID不能为空' };
      const task = taskRepo.changeQuadrant(input);
      if (!task) return { success: false, error: '任务不存在' };
      sendToRenderer(getWindow(), 'task:changed', {
        action: 'quadrantChanged',
        taskId: task.id,
        quadrant: task.quadrant,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      } as TaskChangedEvent);
      return { success: true, data: task };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('task:reorder', (_event, input: ReorderInput) => {
    try {
      if (!input.id) return { success: false, error: '任务ID不能为空' };
      if (input.targetIndex < 0) return { success: false, error: '目标位置无效' };
      const ok = taskRepo.reorder(input);
      if (!ok) return { success: false, error: '任务不存在' };
      sendToRenderer(getWindow(), 'task:changed', {
        action: 'reordered',
        taskId: input.id,
        quadrant: input.quadrant,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      } as TaskChangedEvent);
      return { success: true };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });
}
