import { ipcMain, BrowserWindow } from 'electron';
import { stepRepo } from '../db/step.repo';
import type { CreateStepInput, UpdateStepInput } from '@shared/types';

function sendToRenderer(window: BrowserWindow | null, channel: string, data: unknown): void {
  if (window && !window.isDestroyed()) {
    window.webContents.send(channel, data);
  }
}

export function registerStepIpc(getWindow: () => BrowserWindow | null): void {
  ipcMain.handle('step:create', (_event, input: CreateStepInput) => {
    try {
      if (!input.task_id) return { success: false, error: '任务ID不能为空' };
      if (!input.content || input.content.trim() === '') {
        return { success: false, error: '步骤内容不能为空' };
      }
      const step = stepRepo.create(input);
      // 推送事件：步骤创建 = 所属任务被更新
      sendToRenderer(getWindow(), 'task:changed', {
        action: 'updated',
        taskId: input.task_id,
        quadrant: 'not-urgent-not-important',
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      });
      return { success: true, data: step };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('step:update', (_event, input: UpdateStepInput) => {
    try {
      if (!input.id) return { success: false, error: '步骤ID不能为空' };
      if (!input.content || input.content.trim() === '') {
        return { success: false, error: '步骤内容不能为空' };
      }
      const step = stepRepo.update(input);
      if (!step) return { success: false, error: '步骤不存在' };
      sendToRenderer(getWindow(), 'task:changed', {
        action: 'updated',
        taskId: step.task_id,
        quadrant: 'not-urgent-not-important',
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      });
      return { success: true, data: step };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('step:delete', (_event, id: string) => {
    try {
      if (!id) return { success: false, error: '步骤ID不能为空' };
      // 删除前获取 task_id 用于事件推送
      const step = stepRepo.getById(id);
      const taskId = step?.task_id;
      const deleted = stepRepo.delete(id);
      if (!deleted) return { success: false, error: '步骤不存在' };
      if (taskId) {
        sendToRenderer(getWindow(), 'task:changed', {
          action: 'updated',
          taskId,
          quadrant: 'not-urgent-not-important',
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        });
      }
      return { success: true };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('step:toggle', (_event, id: string) => {
    try {
      if (!id) return { success: false, error: '步骤ID不能为空' };
      const result = stepRepo.toggle(id);
      if (!result) return { success: false, error: '步骤不存在' };
      const step = stepRepo.getById(id);
      if (step) {
        sendToRenderer(getWindow(), 'task:changed', {
          action: 'updated',
          taskId: step.task_id,
          quadrant: 'not-urgent-not-important',
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        });
      }
      return { success: true, data: result };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('step:reorder', (_event, input: { id: string; targetIndex: number }) => {
    try {
      if (!input.id) return { success: false, error: '步骤ID不能为空' };
      if (input.targetIndex < 0) return { success: false, error: '目标位置无效' };
      const ok = stepRepo.reorder(input.id, input.targetIndex);
      if (!ok) return { success: false, error: '步骤不存在' };
      const step = stepRepo.getById(input.id);
      if (step) {
        sendToRenderer(getWindow(), 'task:changed', {
          action: 'updated',
          taskId: step.task_id,
          quadrant: 'not-urgent-not-important',
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        });
      }
      return { success: true };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('step:getByTaskId', (_event, taskId: string) => {
    try {
      if (!taskId) return { success: false, error: '任务ID不能为空' };
      const steps = stepRepo.getByTaskId(taskId);
      return { success: true, data: steps };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });
}
