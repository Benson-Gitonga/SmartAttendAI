import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * A one-time clean-up of the live database: remove everything added since a
 * moment in time, keeping what was there before.
 *
 * On the first start after a deploy that carries a new CLEANUP, the server
 * copies the database to backups/before-cleanup-<id>.db, then deletes rows
 * created at or after `since` (UTC): schools, accounts, classes, students
 * (with their cards, attendance and follow-ups), attendance marks (including
 * past days imported since then), register corrections, follow-ups, invites,
 * sign-in links and the audit entries. A marker file next to the database
 * stops it running again.
 *
 * Changes made since then to rows that already existed (an edited name, a
 * moved student) are not undone. Only runs in production with a database
 * file, never in development or tests.
 */
export const CLEANUP = {
  id: '2026-11-30-remove-today',
  since: '2026-11-29 21:00:00', // midnight 30 November, Kenya time (UTC+3)
};

/**
 * @param {import('better-sqlite3').Database} db
 * @param {{ dbPath: string, production: boolean, cleanup?: {id: string, since: string} }} opts
 * @returns {{ backup: string, removed: Record<string, number> } | null}
 */
export function removeAddedSinceOnce(db, { dbPath, production, cleanup = CLEANUP }) {
  if (!production || !cleanup?.id || !dbPath || dbPath === ':memory:') return null;
  const dir = dirname(dbPath);
  const marker = join(dir, `.cleanup-${cleanup.id}`);
  if (existsSync(marker)) return null;

  const backupDir = join(dir, 'backups');
  mkdirSync(backupDir, { recursive: true });
  const backup = join(backupDir, `before-cleanup-${cleanup.id}.db`);
  if (!existsSync(backup)) db.prepare('VACUUM INTO ?').run(backup);

  const since = cleanup.since;
  // Kenya's date for `since` (UTC+3), for date-only columns like enrolled_at.
  const sinceLocalDate = db.prepare("SELECT date(?, '+3 hours') AS d").get(since).d;
  const removed = {};
  const run = (label, sql, ...args) => {
    removed[label] = (removed[label] ?? 0) + db.prepare(sql).run(...args).changes;
  };
  const after = (col) => `datetime(${col}) >= datetime(?)`;

  db.pragma('foreign_keys = ON');
  db.transaction(() => {
    // Whole schools first: their accounts, classes, students and marks go with them.
    run('schools', `DELETE FROM schools WHERE ${after('created_at')}`, since);
    run('accounts', `DELETE FROM users WHERE ${after('created_at')}`, since);
    run('classes', `DELETE FROM class_groups WHERE ${after('created_at')}`, since);
    // Students added since: enrolled, or first given a card, at or after `since`.
    // (An attendance import can backdate enrolled_at, so the audit log and cards count too.)
    run('students', `
      DELETE FROM students WHERE enrolled_at >= ?
         OR student_id IN (SELECT record_id FROM audit_log WHERE action = 'student.enrolled' AND ${after('timestamp')})
         OR student_id IN (SELECT student_id FROM id_cards GROUP BY student_id HAVING ${after('MIN(issued_at)')})`,
    sinceLocalDate, since, since);
    run('attendance', `DELETE FROM attendance_events WHERE ${after('created_at')}`, since);
    run('register corrections', `DELETE FROM attendance_overrides WHERE ${after('created_at')}`, since);
    run('follow-ups', `DELETE FROM follow_ups WHERE ${after('created_at')}`, since);
    run('invites', `DELETE FROM school_invites WHERE ${after('created_at')}`, since);
    run('sign-in links', `DELETE FROM email_tokens WHERE ${after('created_at')}`, since);
    run('set-up codes', `DELETE FROM setup_codes WHERE ${after('created_at')}`, since);
    run('sync queue', `DELETE FROM sync_queue WHERE ${after('created_at')}`, since);
    run('audit log', `DELETE FROM audit_log WHERE ${after('timestamp')}`, since);
  })();

  writeFileSync(marker, `Removed rows added since ${since} UTC at ${new Date().toISOString()}: ${JSON.stringify(removed)}; backup at ${backup}\n`);
  return { backup, removed };
}

/**
 * A one-time clear of every attendance mark for one day (and its register
 * corrections, via the cascade), whenever it was added. Used to give the demo
 * a clean "today". Backed up first; a marker stops it running again.
 */
export const CLEAR_DAY = { id: '2026-11-30-clear-today-attendance', date: '2026-11-30' };

/**
 * @param {import('better-sqlite3').Database} db
 * @param {{ dbPath: string, production: boolean, clear?: {id: string, date: string} }} opts
 * @returns {{ backup: string, removed: number } | null}
 */
export function clearAttendanceDayOnce(db, { dbPath, production, clear = CLEAR_DAY }) {
  if (!production || !clear?.id || !dbPath || dbPath === ':memory:') return null;
  const dir = dirname(dbPath);
  const marker = join(dir, `.cleanup-${clear.id}`);
  if (existsSync(marker)) return null;

  mkdirSync(join(dir, 'backups'), { recursive: true });
  const backup = join(dir, 'backups', `before-cleanup-${clear.id}.db`);
  if (!existsSync(backup)) db.prepare('VACUUM INTO ?').run(backup);

  db.pragma('foreign_keys = ON');
  const removed = db.transaction(() => {
    db.prepare('DELETE FROM attendance_overrides WHERE date = ?').run(clear.date);
    return db.prepare('DELETE FROM attendance_events WHERE date = ?').run(clear.date).changes;
  })();
  writeFileSync(marker, `Cleared ${removed} attendance marks for ${clear.date} at ${new Date().toISOString()}; backup at ${backup}\n`);
  return { backup, removed };
}
