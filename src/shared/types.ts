// === 枚举 ===

export type Quadrant =
  | 'urgent-important'
  | 'not-urgent-important'
  | 'urgent-not-important'
  | 'not-urgent-not-important';

export type TaskStatus = 'todo' | 'done';

export const QUADRANTS: Quadrant[] = [
  'urgent-important',
  'not-urgent-important',
  'urgent-not-important',
  'not-urgent-not-important',
];

export const QUADRANT_COLORS: Record<Quadrant, string> = {
  'urgent-important': '#EF4444',
  'not-urgent-important': '#3B82F6',
  'urgent-not-important': '#F97316',
  'not-urgent-not-important': '#6B7280',
};

export const QUADRANT_LABELS: Record<Quadrant, string> = {
  'urgent-important': '重要且紧急',
  'not-urgent-important': '重要不紧急',
  'urgent-not-important': '紧急不重要',
  'not-urgent-not-important': '不重要不紧急',
};

// === 实体 ===

export interface Task {
  id: string;
  title: string;
  description: string;
  experience: string;
  quadrant: Quadrant;
  status: TaskStatus;
  due_date: string | null;
  is_favorited: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface TaskWithSteps extends Task {
  steps: TaskStep[];
}

export interface TaskStep {
  id: string;
  task_id: string;
  content: string;
  is_checked: boolean;
  sort_order: number;
  created_at: string;
}

export interface DailySnapshot {
  id: string;
  date: string;
  snapshot_data: string;
  created_at: string;
}

export interface Archive {
  id: string;
  name: string;
  description: string;
  snapshot_data: string;
  created_at: string;
}

export interface ArchiveSummary {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

// === 快照内嵌结构 ===

export interface SnapshotPayload {
  version: number;
  tasks: SnapshotTask[];
}

export interface SnapshotTask {
  id: string;
  title: string;
  description: string;
  experience: string;
  quadrant: Quadrant;
  status: TaskStatus;
  due_date: string | null;
  is_favorited: boolean;
  steps: SnapshotStep[];
  created_at: string;
  completed_at: string | null;
  updated_at: string;
}

export interface SnapshotStep {
  content: string;
  is_checked: boolean;
}

// === API ===

export interface ApiResult<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
}

export type ApiResponse<T> = ApiResult<T> | ApiError;

// === 请求输入 ===

export interface CreateTaskInput {
  title: string;
  quadrant: Quadrant;
  description?: string;
  due_date?: string;
}

export interface UpdateTaskInput {
  id: string;
  title?: string;
  description?: string;
  experience?: string;
  due_date?: string | null;
}

export interface ChangeQuadrantInput {
  id: string;
  quadrant: Quadrant;
}

export interface ReorderInput {
  id: string;
  targetIndex: number;
  quadrant: Quadrant;
}

export interface CreateStepInput {
  task_id: string;
  content: string;
}

export interface UpdateStepInput {
  id: string;
  content: string;
}

export interface CreateArchiveInput {
  name: string;
  description?: string;
}

// === 分组任务 ===

export type TasksByQuadrant = Record<Quadrant, TaskWithSteps[]>;

// === 推送事件 ===

export type TaskChangeAction =
  | 'created'
  | 'updated'
  | 'deleted'
  | 'quadrantChanged'
  | 'statusToggled'
  | 'favoriteToggled'
  | 'reordered';

export interface TaskChangedEvent {
  action: TaskChangeAction;
  taskId: string;
  quadrant: Quadrant;
  timestamp: string;
}

export interface SnapshotCreatedEvent {
  date: string;
  snapshotId: string;
  timestamp: string;
}
