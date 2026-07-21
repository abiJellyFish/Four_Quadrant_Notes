import { BrowserWindow } from 'electron';
import { registerTaskIpc } from './task.ipc';
import { registerStepIpc } from './step.ipc';
import { registerSnapshotIpc } from './snapshot.ipc';
import { registerArchiveIpc } from './archive.ipc';

let mainWindow: BrowserWindow | null = null;

export function getMainWindow(): BrowserWindow | null {
  return mainWindow;
}

export function setMainWindow(win: BrowserWindow): void {
  mainWindow = win;
}

export function registerAllIpc(): void {
  registerTaskIpc(() => mainWindow);
  registerStepIpc(() => mainWindow);      // step 变更需推送 task:changed 事件
  registerSnapshotIpc(() => mainWindow);
  registerArchiveIpc();
}
