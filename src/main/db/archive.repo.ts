import { v4 as uuidv4 } from 'uuid';
import { getDb } from './connection';
import { taskRepo } from './task.repo';
import { stepRepo } from './step.repo';
import { serializeSnapshot, CURRENT_VERSION } from './snapshot.repo';
import type { Archive, ArchiveSummary, CreateArchiveInput, SnapshotPayload } from '@shared/types';

export const archiveRepo = {
  create(input: CreateArchiveInput): Archive {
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
      'INSERT INTO archives (id, name, description, snapshot_data, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(id, input.name, input.description ?? '', jsonStr, now);
    return { id, name: input.name, description: input.description ?? '', snapshot_data: jsonStr, created_at: now };
  },

  getAll(): ArchiveSummary[] {
    const db = getDb();
    const rows = db.prepare(
      'SELECT id, name, description, created_at FROM archives ORDER BY created_at DESC'
    ).all() as ArchiveSummary[];
    return rows;
  },

  getById(id: string): Archive | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM archives WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: row.id as string,
      name: row.name as string,
      description: row.description as string,
      snapshot_data: row.snapshot_data as string,
      created_at: row.created_at as string,
    };
  },

  delete(id: string): boolean {
    const db = getDb();
    const result = db.prepare('DELETE FROM archives WHERE id = ?').run(id);
    return result.changes > 0;
  },
};
