import { ipcMain, BrowserWindow } from 'electron';
import { snapshotRepo } from '../db/snapshot.repo';
import type { SnapshotCreatedEvent } from '@shared/types';

export function registerSnapshotIpc(getWindow: () => BrowserWindow | null): void {
  ipcMain.handle('snapshot:createDaily', (_event, date: string) => {
    try {
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return { success: false, error: '日期格式无效' };
      }
      const snapshot = snapshotRepo.createDaily(date);
      const win = getWindow();
      if (win && !win.isDestroyed()) {
        win.webContents.send('snapshot:created', {
          date,
          snapshotId: snapshot.id,
          timestamp: snapshot.created_at,
        } as SnapshotCreatedEvent);
      }
      return { success: true, data: snapshot };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('snapshot:getByDate', (_event, date: string) => {
    try {
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return { success: false, error: '日期格式无效' };
      }
      const snapshot = snapshotRepo.getByDate(date);
      return { success: true, data: snapshot };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });

  ipcMain.handle('snapshot:getDates', () => {
    try {
      const dates = snapshotRepo.getDates();
      return { success: true, data: dates };
    } catch (e) {
      return { success: false, error: (e as Error).message || '数据库错误' };
    }
  });
}
