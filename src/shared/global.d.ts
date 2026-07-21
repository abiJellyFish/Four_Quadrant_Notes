import type { ApiResponse, Task, TaskWithSteps, TaskStep, DailySnapshot, Archive, ArchiveSummary, TasksByQuadrant, CreateTaskInput, UpdateTaskInput, ChangeQuadrantInput, ReorderInput, CreateStepInput, UpdateStepInput, CreateArchiveInput, TaskChangedEvent, SnapshotCreatedEvent } from './types';

export interface ElectronAPI {
  task: {
    create(data: CreateTaskInput): Promise<ApiResponse<Task>>;
    update(data: UpdateTaskInput): Promise<ApiResponse<Task>>;
    delete(id: string): Promise<ApiResponse<void>>;
    getAll(): Promise<ApiResponse<TasksByQuadrant>>;
    getById(id: string): Promise<ApiResponse<TaskWithSteps>>;
    getByQuadrant(quadrant: string): Promise<ApiResponse<TaskWithSteps[]>>;
    getFavorites(): Promise<ApiResponse<Task[]>>;
    getCompleted(): Promise<ApiResponse<TaskWithSteps[]>>;
    toggleFavorite(id: string): Promise<ApiResponse<{ id: string; is_favorited: boolean }>>;
    toggleStatus(id: string): Promise<ApiResponse<{ id: string; status: string; completed_at: string | null }>>;
    changeQuadrant(id: string, quadrant: string): Promise<ApiResponse<Task>>;
    reorder(id: string, targetIndex: number, quadrant: string): Promise<ApiResponse<void>>;
  };
  step: {
    create(data: CreateStepInput): Promise<ApiResponse<TaskStep>>;
    update(data: UpdateStepInput): Promise<ApiResponse<TaskStep>>;
    delete(id: string): Promise<ApiResponse<void>>;
    toggle(id: string): Promise<ApiResponse<{ id: string; is_checked: boolean }>>;
    reorder(id: string, targetIndex: number): Promise<ApiResponse<void>>;
    getByTaskId(taskId: string): Promise<ApiResponse<TaskStep[]>>;
  };
  snapshot: {
    createDaily(date: string): Promise<ApiResponse<DailySnapshot>>;
    getByDate(date: string): Promise<ApiResponse<DailySnapshot | null>>;
    getDates(): Promise<ApiResponse<string[]>>;
  };
  archive: {
    create(data: CreateArchiveInput): Promise<ApiResponse<Archive>>;
    getAll(): Promise<ApiResponse<ArchiveSummary[]>>;
    getById(id: string): Promise<ApiResponse<Archive>>;
    delete(id: string): Promise<ApiResponse<void>>;
  };
}

export interface ElectronEvents {
  on(channel: 'task:changed', callback: (data: TaskChangedEvent) => void): void;
  on(channel: 'snapshot:created', callback: (data: SnapshotCreatedEvent) => void): void;
  off(channel: 'task:changed', callback: (data: TaskChangedEvent) => void): void;
  off(channel: 'snapshot:created', callback: (data: SnapshotCreatedEvent) => void): void;
  off(channel: string, callback: (...args: unknown[]) => void): void;
}

declare global {
  interface Window {
    api: ElectronAPI;
    electron: ElectronEvents;
  }
}
