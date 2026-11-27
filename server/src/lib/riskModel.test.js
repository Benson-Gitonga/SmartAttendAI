import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { assessStudent, assessmentDate, detectPatterns, isAssessable, MIN_ASSESSABLE_DAYS } from './riskModel.js';
import riskModel from '../data/riskModel.json' with { type: 'json' };

function isoAddDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

/** Build `count` consecutive school-day rows ending `endGapDays` before asOf. */
function schoolDayRows(asOf, { count, status, endGapDays = 0 }) {
  const rows = [];
  let date = isoAddDays(asOf, -endGapDays);
  let made = 0;
  while (made < count) {
    date = isoAddDays(date, -1);
    const dow = new Date(date).getDay();
    if (dow >= 1 && dow <= 5) {
      rows.push({ date, status });
      made += 1;
    }
  }
  return rows;
}

const ASOF = '2026-03-16'; // a Monday in Term 1 2026
const TERM_1_START = '2026-01-05';

/**
 * A status for every school day from the start of term to `asOf`. Term
 * features count missing days as absences, so fixtures must cover the whole term.
 */
function termRows(asOf, patternFor) {
  const rows = [];
  let date = TERM_1_START;
  let i = 0;
  while (date < asOf) {
    const dow = new Date(date).getDay();
    if (dow >= 1 && dow <= 5) {
      rows.push({ date, status: patternFor(date, i) });
      i += 1;
    }
    date = isoAddDays(date, 1);
  }
  return rows;
}

describe('isAssessable', () => {
  test('false below MIN_ASSESSABLE_DAYS of recorded school days', () => {
    const rows = schoolDayRows(ASOF, { count: MIN_ASSESSABLE_DAYS - 1, status: 'present' });
    assert.equal(isAssessable(rows), false);
  });
  test('true at MIN_ASSESSABLE_DAYS', () => {
    const rows = schoolDayRows(ASOF, { count: MIN_ASSESSABLE_DAYS, status: 'present' });
    assert.equal(isAssessable(rows), true);
  });
});

describe('assessStudent', () => {
  test('null when not enough history', () => {
    assert.equal(assessStudent([]), null);
  });

  test('perfect attendance is green with a low probability', () => {
    const rows = termRows(ASOF, () => 'present');
    const result = assessStudent(rows, ASOF);
    assert.equal(result.flag, 'green');
    assert.ok(result.dropoutProbability < 0.2, `expected a low probability, got ${result.dropoutProbability}`);
  });

  test('red for a student on a long consecutive absence streak', () => {
    const absentRows = schoolDayRows(ASOF, { count: 6, status: 'absent', endGapDays: 0 });
    const earliestAbsentDate = absentRows[absentRows.length - 1].date;
    const presentRows = schoolDayRows(earliestAbsentDate, { count: 20, status: 'present', endGapDays: 0 });
    const result = assessStudent([...absentRows, ...presentRows], ASOF);
    assert.equal(result.flag, 'red');
    assert.equal(result.mlFlag, 'red');
    assert.ok(result.dropoutProbability >= riskModel.redThreshold);
  });

  test('amber (not red) for a mostly-present student with a few scattered absences', () => {
    // One absence every 8th school day.
    const rows = termRows(ASOF, (date, i) => (i % 8 === 0 ? 'absent' : 'present'));
    const result = assessStudent(rows, ASOF);
    assert.equal(result.flag, 'amber');
  });

  test('green for a student who misses only the odd day', () => {
    // One absence every 10th school day.
    const rows = termRows(ASOF, (date, i) => (i % 10 === 0 ? 'absent' : 'present'));
    const result = assessStudent(rows, ASOF);
    assert.equal(result.flag, 'green');
  });
});

describe('detectPatterns', () => {
  test('4 school days absent in a row is red, ongoing', () => {
    // Fri Mar 13 back to Tue Mar 10.
    const rows = termRows(ASOF, (date) => (date >= '2026-03-10' ? 'absent' : 'present'));
    assert.deepEqual(detectPatterns(rows, ASOF), [
      { kind: 'streak', flag: 'red', days: 4, from: '2026-03-10', to: '2026-03-13', ongoing: true },
    ]);
  });

  test('3 in a row is not a pattern', () => {
    const rows = termRows(ASOF, (date) => (date >= '2026-03-11' ? 'absent' : 'present'));
    assert.deepEqual(detectPatterns(rows, ASOF), []);
  });

  test('a day with no register neither counts nor breaks the run', () => {
    const rows = termRows(ASOF, (date) => (date >= '2026-03-09' ? 'absent' : 'present'))
      .filter((r) => r.date !== '2026-03-11');
    assert.equal(detectPatterns(rows, ASOF)[0].days, 4);
  });

  test('every Monday missed is an amber weekday habit', () => {
    const rows = termRows(ASOF, (date) => (new Date(`${date}T00:00`).getDay() === 1 ? 'absent' : 'present'));
    assert.deepEqual(detectPatterns(rows, ASOF), [
      { kind: 'weekday', flag: 'amber', weekday: 'Monday', missed: 4, of: 4 },
    ]);
  });
});

describe('assessStudent with patterns', () => {
  test('a 4-day streak is red even if the model says otherwise, and keeps the model score', () => {
    const rows = termRows(ASOF, (date) => (date >= '2026-03-10' ? 'absent' : 'present'));
    const result = assessStudent(rows, ASOF);
    assert.equal(result.flag, 'red');
    assert.equal(result.overridden, result.mlFlag !== 'red');
    assert.equal(result.patterns[0].kind, 'streak');
    assert.ok(result.dropoutProbability > 0 && result.dropoutProbability < 1);
  });
});

describe('career attendance rate', () => {
  test('counts from the first record and skips term holidays (Idd-ul-Fitr 2026-03-20)', () => {
    const rows = termRows(ASOF, (date) => (date === '2026-03-20' ? null : 'present')).filter((r) => r.status);
    assert.equal(assessStudent(rows, ASOF).features.attendance_rate_career, 1);
  });

  test('carries the whole history, not just the recent windows', () => {
    const rows = termRows(ASOF, (date) => (date < '2026-02-02' ? 'absent' : 'present'));
    const { features } = assessStudent(rows, ASOF);
    assert.equal(features.attendance_rate_w3, 1);
    assert.ok(features.attendance_rate_career < 0.8);
  });
});

describe('assessmentDate', () => {
  test('is today while registers are up to date', () => {
    assert.equal(assessmentDate([{ date: '2026-11-26' }, { date: '2026-11-27' }], '2026-11-27'), '2026-11-27');
    assert.equal(assessmentDate([{ date: '2026-11-26' }], '2026-11-27'), '2026-11-27');
    assert.equal(assessmentDate([], '2026-11-27'), '2026-11-27');
  });

  test('is the day after the last record when the records stop earlier', () => {
    assert.equal(assessmentDate([{ date: '2026-03-02' }, { date: '2026-07-31' }], '2026-11-27'), '2026-08-01');
  });

  test('ignores records dated after today', () => {
    assert.equal(assessmentDate([{ date: '2026-07-31' }, { date: '2027-01-05' }], '2026-11-27'), '2026-08-01');
  });
});
