import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { openDatabase } from './index.js';
import { removeAddedSinceOnce } from './removeAddedSince.js';

const CLEANUP = { id: 't1', since: '2026-11-29 21:00:00' }; // midnight 30 Nov, Kenya time
const BEFORE = '2026-11-29 15:00:00';
const AFTER = '2026-11-30 06:00:00';

function setUp() {
  const dir = mkdtempSync(join(tmpdir(), 'sa-cleanup-'));
  const dbPath = join(dir, 'smartattend.db');
  const db = openDatabase(dbPath);
  const ins = (sql, ...a) => db.prepare(sql).run(...a);

  // Yesterday: a school, its admin, a class with one student and a mark.
  ins(`INSERT INTO schools (school_id, name, created_at) VALUES ('s-old', 'Old School', ?)`, BEFORE);
  ins(`INSERT INTO users (user_id, email, full_name, role, school_id, created_at) VALUES ('u-admin', 'head@old.ke', 'Head', 'admin', 's-old', ?)`, BEFORE);
  ins(`INSERT INTO class_groups (class_group_id, school_id, grade, academic_year, created_at) VALUES ('c-old', 's-old', 'Form 1', 2026, ?)`, BEFORE);
  ins(`INSERT INTO students (student_id, class_group_id, admission_no, full_name, enrolled_at) VALUES ('st-old', 'c-old', '1', 'Old Student', '2026-11-29')`);
  ins(`INSERT INTO id_cards (card_uid, student_id, issued_at) VALUES ('CARD-OLD', 'st-old', ?)`, BEFORE);
  ins(`INSERT INTO attendance_events (event_id, student_id, date, status, capture_method, created_at) VALUES ('e-old', 'st-old', '2026-11-27', 'present', 'manual', ?)`, BEFORE);

  // Today: a teacher, a class, a student in the old class whose enrolment an
  // import backdated, a mark imported for a past day, a new school.
  ins(`INSERT INTO users (user_id, email, full_name, role, school_id, created_at) VALUES ('u-teacher', 't@old.ke', 'Teacher', 'teacher', 's-old', ?)`, AFTER);
  ins(`INSERT INTO class_groups (class_group_id, school_id, grade, academic_year, created_at) VALUES ('c-new', 's-old', 'Form 2', 2026, ?)`, AFTER);
  ins(`INSERT INTO students (student_id, class_group_id, admission_no, full_name, enrolled_at) VALUES ('st-new', 'c-old', '2', 'New Student', '2026-06-01')`);
  ins(`INSERT INTO id_cards (card_uid, student_id, issued_at) VALUES ('CARD-NEW', 'st-new', ?)`, AFTER);
  ins(`INSERT INTO attendance_events (event_id, student_id, date, status, capture_method, created_at) VALUES ('e-new', 'st-old', '2026-10-01', 'absent', 'import', '2026-11-30T07:00:00.000Z')`);
  ins(`INSERT INTO schools (school_id, name, created_at) VALUES ('s-new', 'New School', ?)`, AFTER);
  return { dir, dbPath, db };
}

const ids = (db, sql) => db.prepare(sql).all().map((r) => Object.values(r)[0]);

test('removes what was added since midnight and keeps what was there before', () => {
  const { dir, dbPath, db } = setUp();
  const done = removeAddedSinceOnce(db, { dbPath, production: true, cleanup: CLEANUP });
  assert.ok(done);

  assert.deepEqual(ids(db, 'SELECT school_id FROM schools'), ['s-old']);
  assert.deepEqual(ids(db, 'SELECT user_id FROM users'), ['u-admin']);
  assert.deepEqual(ids(db, 'SELECT class_group_id FROM class_groups'), ['c-old']);
  assert.deepEqual(ids(db, 'SELECT student_id FROM students'), ['st-old']);
  assert.deepEqual(ids(db, 'SELECT card_uid FROM id_cards'), ['CARD-OLD']);
  assert.deepEqual(ids(db, 'SELECT event_id FROM attendance_events'), ['e-old']);

  // The backup still has everything.
  const backup = new Database(done.backup, { readonly: true });
  assert.equal(backup.prepare('SELECT COUNT(*) AS n FROM students').get().n, 2);
  backup.close();

  // Runs once only.
  db.prepare(`INSERT INTO schools (school_id, name) VALUES ('s-later', 'Later School')`).run();
  assert.equal(removeAddedSinceOnce(db, { dbPath, production: true, cleanup: CLEANUP }), null);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM schools WHERE school_id = 's-later'`).get().n, 1);
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

test('never runs outside production', () => {
  const { dir, dbPath, db } = setUp();
  assert.equal(removeAddedSinceOnce(db, { dbPath, production: false, cleanup: CLEANUP }), null);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM schools').get().n, 2);
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

test("clears one day's attendance once, whenever it was added, and nothing else", async () => {
  const { clearAttendanceDayOnce } = await import('./removeAddedSince.js');
  const { dir, dbPath, db } = setUp();
  db.prepare(`INSERT INTO attendance_events (event_id, student_id, date, status, capture_method, created_at) VALUES ('e-today', 'st-old', '2026-11-30', 'present', 'card', '2026-11-30 09:00:00')`).run();
  const done = clearAttendanceDayOnce(db, { dbPath, production: true, clear: { id: 'd1', date: '2026-11-30' } });
  assert.equal(done.removed, 1);
  assert.deepEqual(ids(db, `SELECT event_id FROM attendance_events ORDER BY event_id`), ['e-new', 'e-old']);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM students').get().n, 2);
  // A mark taken later the same day is kept: it runs once only.
  db.prepare(`INSERT INTO attendance_events (event_id, student_id, date, status, capture_method) VALUES ('e-later', 'st-old', '2026-11-30', 'present', 'manual')`).run();
  assert.equal(clearAttendanceDayOnce(db, { dbPath, production: true, clear: { id: 'd1', date: '2026-11-30' } }), null);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM attendance_events WHERE event_id = 'e-later'`).get().n, 1);
  db.close();
  rmSync(dir, { recursive: true, force: true });
});
