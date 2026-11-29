import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { resetDatabaseOnce } from './resetOnce.js';

function makeDb() {
  const dir = mkdtempSync(join(tmpdir(), 'sa-reset-'));
  const dbPath = join(dir, 'smartattend.db');
  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE schools (school_id TEXT PRIMARY KEY, name TEXT);
    CREATE TABLE users (user_id TEXT PRIMARY KEY, email TEXT UNIQUE,
      school_id TEXT REFERENCES schools(school_id) ON DELETE CASCADE);
    INSERT INTO schools VALUES ('s1', 'Test School');
    INSERT INTO users VALUES ('u1', 'head@school.ke', 's1');
  `);
  writeFileSync(join(dir, 'mail-outbox.json'), '[]');
  return { dir, dbPath, db };
}

test('clears every table once, after a backup, and not again', () => {
  const { dir, dbPath, db } = makeDb();
  const done = resetDatabaseOnce(db, { dbPath, production: true, resetId: 't1' });
  assert.equal(done.rows, 2);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM schools').get().n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM users').get().n, 0);
  assert.equal(existsSync(join(dir, 'mail-outbox.json')), false);

  const backup = new Database(done.backup, { readonly: true });
  assert.equal(backup.prepare('SELECT email FROM users').get().email, 'head@school.ke');
  backup.close();

  // The same email can sign up again, and a restart does not wipe new data.
  db.prepare("INSERT INTO schools VALUES ('s2', 'Fresh School')").run();
  db.prepare("INSERT INTO users VALUES ('u2', 'head@school.ke', 's2')").run();
  assert.equal(resetDatabaseOnce(db, { dbPath, production: true, resetId: 't1' }), null);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM users').get().n, 1);
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

test('never runs outside production or on an in-memory database', () => {
  const { dir, dbPath, db } = makeDb();
  assert.equal(resetDatabaseOnce(db, { dbPath, production: false, resetId: 't1' }), null);
  assert.equal(resetDatabaseOnce(db, { dbPath: ':memory:', production: true, resetId: 't1' }), null);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM users').get().n, 1);
  db.close();
  rmSync(dir, { recursive: true, force: true });
});
