import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../db/index.js';
import { createApp } from '../app.js';
import { testUserAuth, staffHeaders } from '../auth/testing.js';
import { recordAttendance } from '../db/repository.js';

let db;
let server;
let base;
let userAuth;
let headers; // made on the first request of each test

// Requests from a signed-in admin of school-1.
const SCHOOL = 'school-1';
const api = (p, init = {}) => {
  if (!headers) {
    db.prepare('INSERT OR IGNORE INTO schools (school_id, name) VALUES (?, ?)').run(SCHOOL, 'Test School');
    headers = staffHeaders(db, userAuth, { schoolId: SCHOOL, role: 'admin' });
  }
  return fetch(`${base}${p}`, { ...init, headers: { ...headers, ...init.headers } });
};

function isoAddDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

beforeEach(async () => {
  db = openDatabase(':memory:');
  userAuth = testUserAuth(db);
  headers = undefined;
  server = createApp({ db, userAuth, logger: false }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;

  db.prepare(`INSERT INTO schools (school_id, name) VALUES ('school-1', 'Test School')`).run();
  db.prepare(`INSERT INTO class_groups (class_group_id, school_id, grade, stream, academic_year, teacher_name)
              VALUES ('class-a', 'school-1', 'Form 3', 'A', 2026, 'Ms. Otieno')`).run();
  db.prepare(`INSERT INTO class_groups (class_group_id, school_id, grade, stream, academic_year, teacher_name)
              VALUES ('class-b', 'school-1', 'Form 4', 'B', 2026, 'Mr. Kamau')`).run();
  db.prepare(`INSERT INTO students (student_id, class_group_id, admission_no, full_name) VALUES
              ('stu-steady', 'class-a', 'A/001', 'Steady Student'),
              ('stu-chronic', 'class-b', 'B/001', 'Chronic Absentee')`).run();
});

afterEach(async () => {
  await new Promise((r) => server.close(r));
  db.close();
});

/** Back-fill 28 school days: 'steady' always present, 'chronic' absent for the last 4 weeks. */
function seedTwoMonthsHistory() {
  const today = new Date();
  for (let n = 40; n >= 1; n -= 1) {
    const date = isoAddDays(
      `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
      -n
    );
    const dow = new Date(date).getDay();
    if (dow === 0 || dow === 6) continue;
    recordAttendance(db, { studentId: 'stu-steady', date, status: 'present', captureMethod: 'import' });
    // 20 days, not 10: the model also uses term position, so a 10-day streak
    // scores just under red on some dates (e.g. 2026-10-10) and the test flaked.
    recordAttendance(db, { studentId: 'stu-chronic', date, status: n <= 20 ? 'absent' : 'present', captureMethod: 'import' });
  }
}

describe('GET /api/admin/schools/:id/overview', () => {
  test('aggregates across every class in the school', async () => {
    seedTwoMonthsHistory();
    const res = await api(`/api/admin/schools/school-1/overview`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.classCount, 2);
    assert.equal(body.studentCount, 2);
    assert.ok(body.flaggedCount >= 1);
  });
});

describe('GET /api/admin/schools/:id/classes', () => {
  test('lists classes with teacher and roster size', async () => {
    const res = await api(`/api/admin/schools/school-1/classes`);
    const { classes } = await res.json();
    assert.equal(classes.length, 2);
    const a = classes.find((c) => c.classGroupId === 'class-a');
    assert.equal(a.teacherName, 'Ms. Otieno');
    assert.equal(a.studentCount, 1);
  });
});

describe('GET /api/admin/schools/:id/flagged', () => {
  test('flags the chronic absentee as red, clearly above the steady student', async () => {
    seedTwoMonthsHistory();
    const res = await api(`/api/admin/schools/school-1/flagged`);
    const { flagged } = await res.json();
    const chronic = flagged.find((f) => f.studentId === 'stu-chronic');
    const steady = flagged.find((f) => f.studentId === 'stu-steady');

    assert.ok(chronic, 'chronic absentee should be flagged');
    assert.equal(chronic.flag, 'red');
    assert.equal(chronic.needsFollowUp, true);
    // "steady" can still be amber (see riskModel.test.js), so only compare scores.
    if (steady) assert.ok(chronic.dropoutProbability > steady.dropoutProbability);
  });
});

describe('risk alerts from uploaded past attendance', () => {
  // A CSV of about eight months that stopped four months ago. The gap after it
  // must not count as months of absence, or every student shows red.
  test('flags the frequent absentee straight away, and not the steady student', async () => {
    const end = new Date();
    end.setMonth(end.getMonth() - 4);
    const start = new Date(end);
    start.setMonth(start.getMonth() - 8);
    const rows = [];
    let i = 0;
    for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      rows.push({ admissionNo: 'A/101', fullName: 'Good Attender', date, status: i % 50 === 0 ? 'absent' : 'present' });
      rows.push({ admissionNo: 'A/102', fullName: 'Often Away', date, status: i % 3 === 0 ? 'absent' : 'present' });
      i += 1;
    }
    for (let k = 0; k < rows.length; k += 1000) {
      const res = await api('/api/admin/classes/class-a/attendance/import', {
        method: 'POST', body: JSON.stringify({ rows: rows.slice(k, k + 1000) }),
      });
      assert.equal(res.status, 201, JSON.stringify(await res.clone().json()));
    }

    const { flagged } = await (await api('/api/admin/schools/school-1/flagged')).json();
    const byName = Object.fromEntries(flagged.map((f) => [f.fullName, f]));
    assert.ok(byName['Often Away'], 'the frequent absentee is flagged');
    assert.notEqual(byName['Good Attender']?.flag, 'red', 'the good attender is not red');
  });
});

describe('follow-ups', () => {
  test('logging a follow-up clears needsFollowUp until it goes stale', async () => {
    seedTwoMonthsHistory();
    const logRes = await api(`/api/admin/students/stu-chronic/follow-ups`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ flag: 'red', method: 'parent_call', note: 'Spoke to guardian', actor: 'admin@school' }),
    });
    assert.equal(logRes.status, 201);

    const flaggedRes = await api(`/api/admin/schools/school-1/flagged`);
    const { flagged } = await flaggedRes.json();
    assert.equal(flagged.find((f) => f.studentId === 'stu-chronic').needsFollowUp, false);

    const historyRes = await api(`/api/admin/students/stu-chronic/follow-ups`);
    const { followUps } = await historyRes.json();
    assert.equal(followUps.length, 1);
    assert.equal(followUps[0].method, 'parent_call');
  });

  test('400 when flag or method is missing', async () => {
    const res = await api(`/api/admin/students/stu-chronic/follow-ups`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ note: 'no flag or method' }),
    });
    assert.equal(res.status, 400);
  });
});
