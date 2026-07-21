import { v4 as uuidv4 } from 'uuid';
import { getDb } from './connection';
import type { TaskStep, CreateStepInput, UpdateStepInput } from '../../shared/types';

export const stepRepo = {
  create(input: CreateStepInput): TaskStep {
    const db = getDb();
    const id = uuidv4();
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const maxOrder = db.prepare(
      'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM task_steps WHERE task_id = ?'
    ).get(input.task_id) as { next: number };
    const stmt = db.prepare(
      'INSERT INTO task_steps (id, task_id, content, sort_order, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    stmt.run(id, input.task_id, input.content, maxOrder.next, now);
    return this.getById(id)!;
  },

  update(input: UpdateStepInput): TaskStep | null {
    const db = getDb();
    db.prepare('UPDATE task_steps SET content = ? WHERE id = ?').run(input.content, input.id);
    return this.getById(input.id);
  },

  delete(id: string): boolean {
    const db = getDb();
    const result = db.prepare('DELETE FROM task_steps WHERE id = ?').run(id);
    return result.changes > 0;
  },

  toggle(id: string): { id: string; is_checked: boolean } | null {
    const db = getDb();
    const step = this.getById(id);
    if (!step) return null;
    const newValue = step.is_checked ? 0 : 1;
    db.prepare('UPDATE task_steps SET is_checked = ? WHERE id = ?').run(newValue, id);
    return { id, is_checked: newValue === 1 };
  },

  reorder(id: string, targetIndex: number): boolean {
    const db = getDb();
    const step = this.getById(id);
    if (!step) return false;
    const steps = db.prepare(
      'SELECT id FROM task_steps WHERE task_id = ? ORDER BY sort_order ASC'
    ).all(step.task_id) as { id: string }[];
    const ids = steps.map(s => s.id);
    const currentIndex = ids.indexOf(id);
    if (currentIndex === -1) return false;
    ids.splice(currentIndex, 1);
    ids.splice(targetIndex, 0, id);
    const updateStmt = db.prepare('UPDATE task_steps SET sort_order = ? WHERE id = ?');
    const tx = db.transaction(() => {
      ids.forEach((stepId, index) => {
        updateStmt.run(index, stepId);
      });
    });
    tx();
    return true;
  },

  getById(id: string): TaskStep | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM task_steps WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: row.id as string,
      task_id: row.task_id as string,
      content: row.content as string,
      is_checked: (row.is_checked as number) === 1,
      sort_order: row.sort_order as number,
      created_at: row.created_at as string,
    };
  },

  getByTaskId(taskId: string): TaskStep[] {
    const db = getDb();
    const rows = db.prepare(
      'SELECT * FROM task_steps WHERE task_id = ? ORDER BY sort_order ASC'
    ).all(taskId) as Record<string, unknown>[];
    return rows.map(row => ({
      id: row.id as string,
      task_id: row.task_id as string,
      content: row.content as string,
      is_checked: (row.is_checked as number) === 1,
      sort_order: row.sort_order as number,
      created_at: row.created_at as string,
    }));
  },
};
