import { v4 as uuidv4 } from 'uuid';
import { getDb } from './connection';
import { taskRepo } from './task.repo';
import { stepRepo } from './step.repo';
import type { DailySnapshot, SnapshotPayload } from '@shared/types';

// === JSON 序列化/反序列化包装（快照数据唯一出入口） ===

export const CURRENT_VERSION = 1;

export function serializeSnapshot(payload: SnapshotPayload): string {
  if (!payload.version || payload.version < 1) {
    throw new Error(`Invalid snapshot version: ${payload.version}`);
  }
  if (!Array.isArray(payload.tasks)) {
    throw new Error('Snapshot payload must contain a tasks array');
  }
  return JSON.stringify(payload);
}

export function deserializeSnapshot(jsonStr: string): SnapshotPayload {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonStr);
  } catch (e) {
    throw new Error(`Failed to parse snapshot JSON: ${(e as Error).message}`);
  }

  const payload = raw as SnapshotPayload;

  if (!payload.version || payload.version > CURRENT_VERSION) {
    throw new Error(
      `Unsupported snapshot version: ${payload.version}. ` +
      `Current version: ${CURRENT_VERSION}. Please upgrade the app.`
    );
  }
  if (!Array.isArray(payload.tasks)) {
    throw new Error('Corrupted snapshot: tasks is not an array');
  }

  return payload;
}

// === 数据访问 ===

export const snapshotRepo = {
  createDaily(date: string): DailySnapshot {
    const db = getDb();
    const tasksByQuadrant = taskRepo.getAll();
    const allTasks: SnapshotPayload['tasks'] = [];
    for (const q of Object.keys(tasksByQuadrant) as (keyof typeof tasksByQuadrant)[]) {
      for (const t of tasksByQuadrant[q]) {
        const steps = stepRepo.getByTaskId(t.id);
        allTasks.push({
          id: t.id, title: t.title, description: t.description,
          experience: t.experience, quadrant: t.quadrant, status: t.status,
          due_date: t.due_date, is_favorited: t.is_favorited,
          steps: steps.map(s => ({ content: s.content, is_checked: s.is_checked })),
          created_at: t.created_at, completed_at: t.completed_at, updated_at: t.updated_at,
        });
      }
    }
    const payload: SnapshotPayload = {
      version: CURRENT_VERSION,
      tasks: allTasks,
    };
    const jsonStr = serializeSnapshot(payload);
    const id = uuidv4();
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    db.prepare(
      'INSERT OR REPLACE INTO daily_snapshots (id, date, snapshot_data, created_at) VALUES (?, ?, ?, ?)'
    ).run(id, date, jsonStr, now);
    return { id, date, snapshot_data: jsonStr, created_at: now };
  },

  getByDate(date: string): DailySnapshot | null {
    const db = getDb();
    const row = db.prepare(
      'SELECT * FROM daily_snapshots WHERE date = ?'
    ).get(date) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: row.id as string,
      date: row.date as string,
      snapshot_data: row.snapshot_data as string,
      created_at: row.created_at as string,
    };
  },

  getDates(): string[] {
    const db = getDb();
    const rows = db.prepare(
      'SELECT date FROM daily_snapshots ORDER BY date DESC'
    ).all() as { date: string }[];
    return rows.map(r => r.date);
  },
};
