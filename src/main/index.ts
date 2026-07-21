import { app, BrowserWindow } from 'electron';
import { join } from 'path';
import { getDb, closeDb } from './db/connection';
import { registerAllIpc, setMainWindow } from './ipc';
import { snapshotRepo } from './db/snapshot.repo';

function getYesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  setMainWindow(mainWindow);

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }
}

// 快照自动生成辅助函数
function autoSnapshotYesterday(): void {
  const yesterday = getYesterdayStr();
  try {
    const existing = snapshotRepo.getByDate(yesterday);
    if (!existing) {
      snapshotRepo.createDaily(yesterday);
      console.log(`[snapshot] Auto-created daily snapshot for ${yesterday}`);
    }
  } catch (e) {
    // 快照失败不应阻塞应用启动
    console.error(`[snapshot] Failed to create snapshot for ${yesterday}:`, e);
  }
}

app.whenReady().then(() => {
  getDb();
  registerAllIpc();

  // 启动时自动生成昨日快照
  autoSnapshotYesterday();

  // 每 30 分钟检查一次，覆盖长时间运行场景（跨越午夜后自动补齐昨日快照）
  setInterval(autoSnapshotYesterday, 30 * 60 * 1000);

  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  closeDb();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
