import { Worker } from 'node:worker_threads';
import { config } from './config.js';
import { getDb, closeDb } from './db/index.js';
import { seed, removeDemoData } from './db/seed.js';
import { seedDemoData } from './db/seedDemoData.js';
import { createApp } from './app.js';
import { resetDatabaseOnce } from './db/resetOnce.js';
import { removeAddedSinceOnce, clearAttendanceDayOnce } from './db/removeAddedSince.js';
import { createMailer } from './mail/mailer.js';
import { startDailyBackups } from './db/backup.js';
import { dirname, join } from 'node:path';

const db = getDb();
// A one-time wipe so the live system starts fresh (backed up first; see resetOnce.js).
const reset = resetDatabaseOnce(db, { dbPath: config.dbPath, production: process.env.NODE_ENV === 'production' });
if (reset) console.log(`  Database cleared once: ${reset.rows} rows removed, backup at ${reset.backup}`);
// A one-time clean-up: remove what was added since a given moment (see removeAddedSince.js).
const cleanup = removeAddedSinceOnce(db, { dbPath: config.dbPath, production: process.env.NODE_ENV === 'production' });
if (cleanup) console.log(`  Clean-up once: removed ${JSON.stringify(cleanup.removed)}, backup at ${cleanup.backup}`);
const cleared = clearAttendanceDayOnce(db, { dbPath: config.dbPath, production: process.env.NODE_ENV === 'production' });
if (cleared) console.log(`  Attendance cleared once: ${cleared.removed} marks, backup at ${cleared.backup}`);
let demo = null;
let demoRemoved = 0;
if (config.demoData) {
  seed(db);
  demo = seedDemoData(db);
} else {
  demoRemoved = removeDemoData(db);
}

// Without SES, the dev outbox is kept next to the database so a restart does
// not lose the links in it.
const mailer = createMailer({
  ...config.mail,
  outboxFile: config.dbPath === ':memory:' ? null : join(dirname(config.dbPath), 'mail-outbox.json'),
});
const app = createApp({ db, mailer });

// A copy of the database once a day, the newest BACKUP_KEEP_DAYS kept.
const backupDir = config.backup.dir || (config.dbPath === ':memory:' ? '' : join(dirname(config.dbPath), 'backups'));
const stopBackups = backupDir && !config.backup.disabled
  ? startDailyBackups(db, { dir: backupDir, keepDays: config.backup.keepDays })
  : null;

const server = app.listen(config.port, () => {
  console.log(`SmartAttend server listening on http://localhost:${config.port}`);
  console.log(`  DB: ${config.dbPath} (journal ${db.pragma('journal_mode', { simple: true })})`);
  console.log(`  Backups: ${stopBackups ? `daily to ${backupDir}, newest ${config.backup.keepDays} kept` : 'off'}`);
  const email = {
    ses: `Amazon SES from ${config.mail.from}`,
    brevo: `Brevo from ${config.mail.from}${config.mail.brevoApiKey ? '' : ' (no BREVO_API_KEY, nothing will send)'}`,
  };
  console.log(`  Email: ${email[config.mail.transport] ?? 'not sent, printed here and listed at /#/dev/outbox'}`);
  console.log(`  Demo data: ${demo ? `on, ${demo.schoolDays} school days back (${demo.records} new records)` : `off${demoRemoved ? `, removed ${demoRemoved} demo schools` : ''} (DEMO_DATA)`}`);
  console.log(`  Cloud sync: ${config.sync.apiUrl && !config.sync.workerDisabled ? config.sync.apiUrl : 'off, no SYNC_API_GATEWAY_URL (records wait in sync_queue)'}`);
  console.log(`  Staff sign-in: ${config.auth.tokenSecret ? 'on' : 'on (no AUTH_TOKEN_SECRET, sign-ins end on restart)'}`);
  console.log(`  System admin: ${
    config.systemAdmin.username && config.systemAdmin.passwordHash
      ? `${config.systemAdmin.username}${config.systemAdmin.tokenSecret ? '' : ' (no SYSTEM_ADMIN_TOKEN_SECRET, sign-ins end on restart)'}`
      : 'not set up, run npm run sysadmin:set -- sysadmin'
  }`);
});

// The sync worker runs in its own thread so a slow AWS call cannot block the server.
// Without SYNC_API_GATEWAY_URL (no AWS yet) it is not started: records wait in
// sync_queue as 'pending' and all go up once the URL is set.
let syncWorker = null;
if (!config.sync.workerDisabled && config.sync.apiUrl) {
  syncWorker = new Worker(new URL('./workers/syncWorker.js', import.meta.url), {
    workerData: { env: process.env },
  });
  syncWorker.on('message', (m) => console.log('[syncWorker]', m));
  syncWorker.on('error', (e) => console.error('[syncWorker] crashed', e));
  syncWorker.on('exit', (code) => {
    if (code !== 0) console.error(`[syncWorker] exited with code ${code}`);
  });
}

function shutdown(signal) {
  console.log(`\n${signal} received, shutting down`);
  stopBackups?.();
  server.close(async () => {
    if (syncWorker) await syncWorker.terminate();
    closeDb();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
