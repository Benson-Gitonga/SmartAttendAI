import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * A one-time wipe of the live database, so the system starts fresh.
 *
 * On the first start after a deploy that carries a new RESET_ID, the server
 * copies the database to backups/before-reset-<id>.db, then deletes every row
 * from every table (schools, accounts, classes, students, cards, attendance,
 * invites, links, audit log) and the dev email outbox. A marker file next to
 * the database stops it from running again on later starts or deploys.
 *
 * The system admin login lives in environment settings, not the database, so
 * it is untouched. Only runs in production with a database file, never in
 * development or tests.
 */
export const RESET_ID = '2026-11-29-fresh-start';

/**
 * @param {import('better-sqlite3').Database} db
 * @param {{ dbPath: string, production: boolean, resetId?: string }} opts
 * @returns {{ backup: string, rows: number } | null} what was done, or null if skipped
 */
export function resetDatabaseOnce(db, { dbPath, production, resetId = RESET_ID }) {
  if (!production || !resetId || !dbPath || dbPath === ':memory:') return null;
  const dir = dirname(dbPath);
  const marker = join(dir, `.reset-${resetId}`);
  if (existsSync(marker)) return null;

  // Back up first; VACUUM INTO writes a complete, consistent copy.
  const backupDir = join(dir, 'backups');
  mkdirSync(backupDir, { recursive: true });
  const backup = join(backupDir, `before-reset-${resetId}.db`);
  if (!existsSync(backup)) db.prepare('VACUUM INTO ?').run(backup);

  const tables = db.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
  ).all().map((t) => t.name);

  db.pragma('foreign_keys = OFF');
  let rows = 0;
  try {
    db.transaction(() => {
      for (const t of tables) rows += db.prepare(`DELETE FROM "${t.replace(/"/g, '""')}"`).run().changes;
    })();
  } finally {
    db.pragma('foreign_keys = ON');
  }

  rmSync(join(dir, 'mail-outbox.json'), { force: true });
  writeFileSync(marker, `Database cleared ${new Date().toISOString()}; ${rows} rows removed; backup at ${backup}\n`);
  return { backup, rows };
}
