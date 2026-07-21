import { contextBridge, ipcRenderer } from 'electron';

const api = {
  task: {
    create: (data: unknown) => ipcRenderer.invoke('task:create', data),
    update: (data: unknown) => ipcRenderer.invoke('task:update', data),
    delete: (id: string) => ipcRenderer.invoke('task:delete', id),
    getAll: () => ipcRenderer.invoke('task:getAll'),
    getById: (id: string) => ipcRenderer.invoke('task:getById', id),
    getByQuadrant: (quadrant: string) => ipcRenderer.invoke('task:getByQuadrant', quadrant),
    getFavorites: () => ipcRenderer.invoke('task:getFavorites'),
    getCompleted: () => ipcRenderer.invoke('task:getCompleted'),
    toggleFavorite: (id: string) => ipcRenderer.invoke('task:toggleFavorite', id),
    toggleStatus: (id: string) => ipcRenderer.invoke('task:toggleStatus', id),
    changeQuadrant: (id: string, quadrant: string) => ipcRenderer.invoke('task:changeQuadrant', { id, quadrant }),
    reorder: (id: string, targetIndex: number, quadrant: string) =>
      ipcRenderer.invoke('task:reorder', { id, targetIndex, quadrant }),
  },
  step: {
    create: (data: unknown) => ipcRenderer.invoke('step:create', data),
    update: (data: unknown) => ipcRenderer.invoke('step:update', data),
    delete: (id: string) => ipcRenderer.invoke('step:delete', id),
    toggle: (id: string) => ipcRenderer.invoke('step:toggle', id),
    reorder: (id: string, targetIndex: number) =>
      ipcRenderer.invoke('step:reorder', { id, targetIndex }),
    getByTaskId: (taskId: string) => ipcRenderer.invoke('step:getByTaskId', taskId),
  },
  snapshot: {
    createDaily: (date: string) => ipcRenderer.invoke('snapshot:createDaily', date),
    getByDate: (date: string) => ipcRenderer.invoke('snapshot:getByDate', date),
    getDates: () => ipcRenderer.invoke('snapshot:getDates'),
  },
  archive: {
    create: (data: unknown) => ipcRenderer.invoke('archive:create', data),
    getAll: () => ipcRenderer.invoke('archive:getAll'),
    getById: (id: string) => ipcRenderer.invoke('archive:getById', id),
    delete: (id: string) => ipcRenderer.invoke('archive:delete', id),
  },
};

const VALID_EVENT_CHANNELS = ['task:changed', 'snapshot:created'] as const;

const listeners = new Map<(...args: unknown[]) => void, (...args: unknown[]) => void>();

const electron = {
  on: (channel: string, callback: (...args: unknown[]) => void) => {
    if (VALID_EVENT_CHANNELS.includes(channel)) {
      const wrapper = (_event: Electron.IpcRendererEvent, ...args: unknown[]) => callback(...args);
      listeners.set(callback, wrapper);
      ipcRenderer.on(channel, wrapper);
    }
  },
  off: (channel: string, callback: (...args: unknown[]) => void) => {
    if (VALID_EVENT_CHANNELS.includes(channel)) {
      const wrapper = listeners.get(callback);
      if (wrapper) {
        ipcRenderer.removeListener(channel, wrapper);
        listeners.delete(callback);
      }
    }
  },
};

contextBridge.exposeInMainWorld('api', api);
contextBridge.exposeInMainWorld('electron', electron);
