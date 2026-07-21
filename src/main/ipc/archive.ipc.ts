import { ipcMain } from 'electron';
import { archiveRepo } from '../db/archive.repo';
import type { CreateArchiveInput } from '@shared/types';

export function registerArchiveIpc(): void {
  ipcMain.handle('archive:create', (_event, input: CreateArchiveInput) => {
    try {
      if (!input.name || input.name.trim() === '') {
        return { success: false, error: '存档名称不能为空' };
      }
      const archive = archiveRepo.create(input);
      return { success: true, data: archive };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('archive:getAll', () => {
    try {
      const archives = archiveRepo.getAll();
      return { success: true, data: archives };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('archive:getById', (_event, id: string) => {
    try {
      if (!id) return { success: false, error: '存档ID不能为空' };
      const archive = archiveRepo.getById(id);
      if (!archive) return { success: false, error: '存档不存在' };
      return { success: true, data: archive };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('archive:delete', (_event, id: string) => {
    try {
      if (!id) return { success: false, error: '存档ID不能为空' };
      const deleted = archiveRepo.delete(id);
      if (!deleted) return { success: false, error: '存档不存在' };
      return { success: true };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });
}
