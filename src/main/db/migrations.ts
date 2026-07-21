import Database from 'better-sqlite3';

const CREATE_TASKS = `
CREATE TABLE IF NOT EXISTS tasks (
    id            TEXT PRIMARY KEY NOT NULL,
    title         TEXT NOT NULL DEFAULT '',
    description   TEXT NOT NULL DEFAULT '',
    experience    TEXT NOT NULL DEFAULT '',
    quadrant      TEXT NOT NULL
                    CHECK(quadrant IN (
                        'urgent-important',
                        'not-urgent-important',
                        'urgent-not-important',
                        'not-urgent-not-important'
                    )),
    status        TEXT NOT NULL DEFAULT 'todo'
                    CHECK(status IN ('todo', 'done')),
    due_date      TEXT,
    is_favorited  INTEGER NOT NULL DEFAULT 0,
    sort_order    INTEGER NOT NULL DEFAULT 0,
    created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    completed_at  TEXT
);

CREATE INDEX IF NOT EXISTS idx_tasks_quadrant ON tasks(quadrant);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_favorited ON tasks(is_favorited);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at);
`;

const CREATE_TASK_STEPS = `
CREATE TABLE IF NOT EXISTS task_steps (
    id          TEXT PRIMARY KEY NOT NULL,
    task_id     TEXT NOT NULL,
    content     TEXT NOT NULL DEFAULT '',
    is_checked  INTEGER NOT NULL DEFAULT 0,
    sort_order  INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_task_steps_task_id ON task_steps(task_id);
`;

const CREATE_DAILY_SNAPSHOTS = `
CREATE TABLE IF NOT EXISTS daily_snapshots (
    id            TEXT PRIMARY KEY NOT NULL,
    date          TEXT NOT NULL UNIQUE,
    snapshot_data TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_daily_snapshots_date ON daily_snapshots(date);
`;

const CREATE_ARCHIVES = `
CREATE TABLE IF NOT EXISTS archives (
    id            TEXT PRIMARY KEY NOT NULL,
    name          TEXT NOT NULL,
    description   TEXT NOT NULL DEFAULT '',
    snapshot_data TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_archives_created_at ON archives(created_at);
`;

const MIGRATIONS: Record<number, (db: Database.Database) => void> = {
  1: (db) => {
    db.exec(CREATE_TASKS);
    db.exec(CREATE_TASK_STEPS);
    db.exec(CREATE_DAILY_SNAPSHOTS);
    db.exec(CREATE_ARCHIVES);
  },
};

export function migrate(db: Database.Database): void {
  const currentVersion = db.pragma('user_version', { simple: true }) as number;
  const versions = Object.keys(MIGRATIONS).map(Number).sort((a, b) => a - b);
  for (const v of versions) {
    if (v > currentVersion) {
      MIGRATIONS[v](db);
      db.pragma(`user_version = ${v}`);
    }
  }
}
