import { v4 as uuidv4 } from 'uuid';
import { getDb } from './connection';
import type {
  Task,
  CreateTaskInput,
  UpdateTaskInput,
  ChangeQuadrantInput,
  ReorderInput,
  Quadrant,
} from '@shared/types';
import { QUADRANTS } from '@shared/types';

function rowToTask(row: Record<string, unknown>): Task {
  return {
    id: row.id as string,
    title: row.title as string,
    description: row.description as string,
    experience: row.experience as string,
    quadrant: row.quadrant as Quadrant,
    status: row.status as 'todo' | 'done',
    due_date: row.due_date as string | null,
    is_favorited: (row.is_favorited as number) === 1,
    sort_order: row.sort_order as number,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
    completed_at: row.completed_at as string | null,
  };
}

export const taskRepo = {
  create(input: CreateTaskInput): Task {
    const db = getDb();
    const id = uuidv4();
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const stmt = db.prepare(`
      INSERT INTO tasks (id, title, description, quadrant, due_date, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, input.title, input.description ?? '', input.quadrant, input.due_date ?? null, now, now);
    return this.getById(id)!;
  },

  update(input: UpdateTaskInput): Task | null {
    const db = getDb();
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const fields: string[] = ['updated_at = ?'];
    const values: unknown[] = [now];

    if (input.title !== undefined) { fields.push('title = ?'); values.push(input.title); }
    if (input.description !== undefined) { fields.push('description = ?'); values.push(input.description); }
    if (input.experience !== undefined) { fields.push('experience = ?'); values.push(input.experience); }
    if (input.due_date !== undefined) { fields.push('due_date = ?'); values.push(input.due_date); }

    values.push(input.id);
    const stmt = db.prepare(`UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);
    return this.getById(input.id);
  },

  delete(id: string): boolean {
    const db = getDb();
    const result = db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    return result.changes > 0;
  },

  getById(id: string): Task | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    return row ? rowToTask(row) : null;
  },

  /** 返回全部任务（不含步骤），按象限分组，sort_order ASC */
  getAll(): Record<Quadrant, Task[]> {
    const db = getDb();
    const result: Record<Quadrant, Task[]> = {
      'urgent-important': [],
      'not-urgent-important': [],
      'urgent-not-important': [],
      'not-urgent-not-important': [],
    };
    for (const q of QUADRANTS) {
      const rows = db.prepare(
        'SELECT * FROM tasks WHERE quadrant = ? ORDER BY sort_order ASC, created_at DESC'
      ).all(q) as Record<string, unknown>[];
      result[q] = rows.map(rowToTask);
    }
    return result;
  },

  /** 返回各象限中仅 status='todo' 的任务（供四象限视图使用） */
  getAllTodo(): Record<Quadrant, Task[]> {
    const db = getDb();
    const result: Record<Quadrant, Task[]> = {
      'urgent-important': [],
      'not-urgent-important': [],
      'urgent-not-important': [],
      'not-urgent-not-important': [],
    };
    for (const q of QUADRANTS) {
      const rows = db.prepare(
        "SELECT * FROM tasks WHERE quadrant = ? AND status = 'todo' ORDER BY sort_order ASC, created_at DESC"
      ).all(q) as Record<string, unknown>[];
      result[q] = rows.map(rowToTask);
    }
    return result;
  },

  getByQuadrant(quadrant: Quadrant): Task[] {
    const db = getDb();
    const rows = db.prepare(
      "SELECT * FROM tasks WHERE quadrant = ? AND status = 'todo' ORDER BY sort_order ASC, created_at DESC"
    ).all(quadrant) as Record<string, unknown>[];
    return rows.map(rowToTask);
  },

  getCompleted(): Task[] {
    const db = getDb();
    const rows = db.prepare(
      "SELECT * FROM tasks WHERE status = 'done' ORDER BY completed_at DESC"
    ).all() as Record<string, unknown>[];
    return rows.map(rowToTask);
  },

  getFavorites(): Task[] {
    const db = getDb();
    const rows = db.prepare(
      'SELECT * FROM tasks WHERE is_favorited = 1 ORDER BY updated_at DESC'
    ).all() as Record<string, unknown>[];
    return rows.map(rowToTask);
  },

  toggleFavorite(id: string): { id: string; is_favorited: boolean } | null {
    const db = getDb();
    const task = this.getById(id);
    if (!task) return null;
    const newValue = task.is_favorited ? 0 : 1;
    db.prepare('UPDATE tasks SET is_favorited = ?, updated_at = ? WHERE id = ?').run(
      newValue,
      new Date().toISOString().replace('T', ' ').slice(0, 19),
      id,
    );
    return { id, is_favorited: newValue === 1 };
  },

  toggleStatus(id: string): { id: string; status: 'todo' | 'done'; completed_at: string | null } | null {
    const db = getDb();
    const task = this.getById(id);
    if (!task) return null;
    const newStatus = task.status === 'todo' ? 'done' : 'todo';
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const completedAt = newStatus === 'done' ? now : null;
    db.prepare('UPDATE tasks SET status = ?, completed_at = ?, updated_at = ? WHERE id = ?').run(
      newStatus, completedAt, now, id,
    );
    return { id, status: newStatus, completed_at: completedAt };
  },

  changeQuadrant(input: ChangeQuadrantInput): Task | null {
    const db = getDb();
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const result = db.prepare(
      'UPDATE tasks SET quadrant = ?, updated_at = ? WHERE id = ?'
    ).run(input.quadrant, now, input.id);
    if (result.changes === 0) return null;
    return this.getById(input.id);
  },

  /** 排序（第一期仅保留接口，UI 在第二期实现） */
  reorder(input: ReorderInput): boolean {
    const db = getDb();
    const tasks = db.prepare(
      'SELECT id FROM tasks WHERE quadrant = ? ORDER BY sort_order ASC'
    ).all(input.quadrant) as { id: string }[];
    const ids = tasks.map(t => t.id);
    const currentIndex = ids.indexOf(input.id);
    if (currentIndex === -1) return false;
    ids.splice(currentIndex, 1);
    ids.splice(input.targetIndex, 0, input.id);
    const updateStmt = db.prepare('UPDATE tasks SET sort_order = ? WHERE id = ?');
    const tx = db.transaction(() => {
      ids.forEach((taskId, index) => {
        updateStmt.run(index, taskId);
      });
    });
    tx();
    return true;
  },
};
