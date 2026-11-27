/**
 * Server-side absenteeism risk, mirroring client/src/lib/riskModel.js.
 * `assessStudent` runs the trained model in `data/riskModel.json`; re-export it
 * with ml/training/export_model.py whenever the model is retrained.
 * `detectPatterns` adds hard rules on top: a pattern can raise the model's
 * flag but never lower it.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const mlModel = JSON.parse(readFileSync(join(here, '..', 'data', 'riskModel.json'), 'utf8'));

const WINDOW_DAYS = 14;
const MONTH_DAYS = 28;
const SIX_WEEK_DAYS = 42;
const ATTENDED = new Set(['present']);

const WEIGHTS = { consecutive: 0.4, monthly_rate: 0.3, day_of_week: 0.15, trend: 0.15 };
const CONSECUTIVE_NORM = 5;
const AMBER_THRESHOLD = 0.35;
const RED_THRESHOLD = 0.6;
const OVERRIDE_STREAK = 5;

/** A follow-up counts as recent for this many days. */
export const FOLLOW_UP_FRESH_DAYS = 14;

/** Minimum recorded school days before a flag is shown at all. */
export const MIN_ASSESSABLE_DAYS = 8;

function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
function addDays(iso, n) {
  const dt = parseISO(iso);
  dt.setDate(dt.getDate() + n);
  return toISO(dt);
}
function isSchoolDay(iso) {
  const g = parseISO(iso).getDay();
  return g >= 1 && g <= 5;
}
function schoolDaysBetween(startISO, endISO) {
  const out = [];
  for (let d = startISO; d < endISO; d = addDays(d, 1)) {
    if (isSchoolDay(d)) out.push(d);
  }
  return out;
}

/** @param {Array<{date:string, status:string}>} history */
export function computeFeatures(history, asOf = toISO(new Date())) {
  const byDate = new Map(history.map((r) => [r.date, r.status]));

  const windowRate = (startISO, endISO) => {
    const days = schoolDaysBetween(startISO, endISO);
    if (days.length === 0) return null;
    const attended = days.filter((d) => ATTENDED.has(byDate.get(d))).length;
    return attended / days.length;
  };

  const w1Start = addDays(asOf, -WINDOW_DAYS);
  const w2Start = addDays(asOf, -WINDOW_DAYS * 2);
  const w3Start = addDays(asOf, -WINDOW_DAYS * 3);

  const rate_w1 = windowRate(w1Start, asOf);
  const rate_w2 = windowRate(w2Start, w1Start);
  const rate_w3 = windowRate(w3Start, w2Start);

  const monthDays = schoolDaysBetween(addDays(asOf, -MONTH_DAYS), asOf);
  const isAbsent = (d) => !ATTENDED.has(byDate.get(d));

  let longestStreak = 0;
  let currentStreak = 0;
  let episodes = 0;
  let prevAbsent = false;
  const dowCounts = new Map();
  let totalAbsences = 0;

  for (const d of monthDays) {
    if (isAbsent(d)) {
      currentStreak += 1;
      longestStreak = Math.max(longestStreak, currentStreak);
      if (!prevAbsent) episodes += 1;
      const g = parseISO(d).getDay();
      dowCounts.set(g, (dowCounts.get(g) || 0) + 1);
      totalAbsences += 1;
      prevAbsent = true;
    } else {
      currentStreak = 0;
      prevAbsent = false;
    }
  }

  const maxDow = dowCounts.size ? Math.max(...dowCounts.values()) : 0;
  const dow_concentration = totalAbsences === 0 ? 0 : maxDow / totalAbsences;
  const attendance_trend = rate_w1 === null || rate_w2 === null ? null : rate_w1 - rate_w2;

  return {
    attendance_rate_w1: rate_w1,
    attendance_rate_w2: rate_w2,
    attendance_rate_w3: rate_w3,
    longest_absence_streak: longestStreak,
    absence_episode_count: episodes,
    dow_concentration,
    attendance_trend,
  };
}

/**
 * The day to assess risk as of: today, or, when the class's records stop
 * earlier (past attendance uploaded from a CSV, or a school back after a
 * break), the day after its last record. Without this, every day between the
 * last record and today counts as missed, and a whole class uploaded up to
 * July shows red in November.
 *
 * @param {Array<{date: string}>} records  the class's (or student's) attendance
 * @param {string} today  'YYYY-MM-DD'
 */
export function assessmentDate(records, today = toISO(new Date())) {
  let last = null;
  for (const r of records ?? []) if (r?.date && r.date < today && (last === null || r.date > last)) last = r.date;
  // Records from today are fine as they are: today is the exclusive bound.
  if ((records ?? []).some((r) => r?.date === today)) return today;
  return last ? addDays(last, 1) : today;
}

export function recordedSchoolDays(history) {
  return history.filter((r) => isSchoolDay(r.date) && r.status).length;
}

export function isAssessable(history) {
  return recordedSchoolDays(history) >= MIN_ASSESSABLE_DAYS;
}

const clip01 = (x) => Math.min(1, Math.max(0, x));
const rateOr1 = (v) => (v == null || Number.isNaN(v) ? 1 : v);
const numOr0 = (v) => (v == null || Number.isNaN(v) ? 0 : v);

export function scoreRisk(f) {
  const streak = numOr0(f.longest_absence_streak);

  const components = {
    consecutive: clip01(streak / CONSECUTIVE_NORM),
    monthly_rate: clip01(1 - (rateOr1(f.attendance_rate_w1) + rateOr1(f.attendance_rate_w2)) / 2),
    day_of_week: clip01(numOr0(f.dow_concentration)),
    trend: clip01(-numOr0(f.attendance_trend)),
  };

  const score =
    WEIGHTS.consecutive * components.consecutive +
    WEIGHTS.monthly_rate * components.monthly_rate +
    WEIGHTS.day_of_week * components.day_of_week +
    WEIGHTS.trend * components.trend;

  const overridden = streak >= OVERRIDE_STREAK;
  const flag = score >= RED_THRESHOLD || overridden ? 'red' : score >= AMBER_THRESHOLD ? 'amber' : 'green';
  const dropoutProbability = clip01(overridden ? Math.max(score, 0.75) : score);

  return { score, flag, dropoutProbability, overridden };
}

// Trained model

// Kenya term dates, copied from ml/training/kenya_calendar.json. Update every school year.
const KENYA_TERMS = [
  { name: 'Term 1 2026', start: '2026-01-05', end: '2026-04-03' },
  { name: 'Term 2 2026', start: '2026-05-04', end: '2026-08-07' },
  { name: 'Term 3 2026', start: '2026-09-01', end: '2026-12-04' },
];

// Public holidays inside the terms above, from the same JSON. Only the career
// rate skips them, since it spans months.
const KENYA_TERM_HOLIDAYS = new Set(['2026-03-20', '2026-04-03', '2026-05-27', '2026-06-01', '2026-10-20']);

const isTermSchoolDay = (iso) =>
  isSchoolDay(iso) && !KENYA_TERM_HOLIDAYS.has(iso) && termContaining(iso) !== null;

/**
 * Attendance rate from the student's first record up to `asOf`, counting only
 * term-time school days, like the training calendar. Null with no history.
 */
function careerRate(history, byDate, asOf) {
  let first = null;
  for (const r of history) {
    if (r.date < asOf && isTermSchoolDay(r.date) && (first === null || r.date < first)) first = r.date;
  }
  if (first === null) return null;
  const days = schoolDaysBetween(first, asOf).filter(isTermSchoolDay);
  return days.filter((d) => ATTENDED.has(byDate.get(d))).length / days.length;
}

function termContaining(asOf) {
  return KENYA_TERMS.find((t) => t.start <= asOf && asOf <= t.end) ?? null;
}

/** Share of a student's marked absences that must have a reason before the
 * reasons count towards the score. The model was trained on schools where
 * about 79% of absences had one; with far fewer, a missing reason would read
 * as "not fees, not illness" and students whose teachers record reasons would
 * score higher than identical students whose teachers do not. */
export const REASON_COVERAGE_MIN = 0.7;
/** Reasons that count as recorded. "unknown" does not, so picking it every
 * time cannot reach the coverage bar. */
const RECORDED_REASONS = new Set(['fee', 'health', 'other']);

/**
 * Absence reasons over the model's four-week window (the same days as the
 * streak and weekday features).
 * @returns {{ absences: number, marked: number, fee: number, health: number,
 *   other: number, notGiven: number, coverage: number|null, used: boolean }}
 *   absences = school days not attended (as the model counts them, including
 *   days with no record); marked = days marked absent, which can carry a
 *   reason; coverage = share of marked days with a recorded reason; used =
 *   whether the reasons feed fee_absence_rate / health_absence_rate.
 */
export function absenceReasonSummary(history, asOf = toISO(new Date())) {
  const byDate = new Map(history.map((r) => [r.date, r]));
  const out = { absences: 0, marked: 0, fee: 0, health: 0, other: 0, notGiven: 0, coverage: null, used: false };
  for (const d of schoolDaysBetween(addDays(asOf, -MONTH_DAYS), asOf)) {
    const r = byDate.get(d);
    if (ATTENDED.has(r?.status)) continue;
    out.absences += 1;
    if (r?.status !== 'absent') continue;
    out.marked += 1;
    if (RECORDED_REASONS.has(r.reason)) out[r.reason] += 1;
    else out.notGiven += 1;
  }
  if (out.marked > 0) {
    out.coverage = (out.fee + out.health + out.other) / out.marked;
    out.used = out.coverage >= REASON_COVERAGE_MIN;
  }
  return out;
}

/**
 * The 5 extra model features. Fee and health rates come from absence reasons
 * when enough are recorded (absenceReasonSummary), else 0. The career rate
 * needs the student's full history, not just the recent weeks.
 */
export function computeMlExtraFeatures(history, asOf = toISO(new Date())) {
  const byDate = new Map(history.map((r) => [r.date, r.status]));
  const term = termContaining(asOf);

  let rate_term = null;
  let days_into_term = null;
  if (term) {
    const days = schoolDaysBetween(term.start, asOf);
    days_into_term = days.length;
    rate_term = days.length
      ? days.filter((d) => ATTENDED.has(byDate.get(d))).length / days.length
      : null;
  }

  const reasons = absenceReasonSummary(history, asOf);
  const reasonRate = (n) => (reasons.used && reasons.absences ? n / reasons.absences : 0);

  return {
    fee_absence_rate: reasonRate(reasons.fee),
    health_absence_rate: reasonRate(reasons.health),
    attendance_rate_term: rate_term,
    days_into_term,
    attendance_rate_career: careerRate(history, byDate, asOf),
  };
}

// Attendance patterns: hard rules on top of the model. Mirrors client/src/lib/riskModel.js.

/** This many school days marked absent in a row always flags red. */
export const PERSISTENT_STREAK_DAYS = 4;
/** Missing this many of the last WEEKDAY_LOOKBACK same weekdays flags amber. */
export const WEEKDAY_HABIT_MISSES = 3;
const WEEKDAY_LOOKBACK = 4;

const DOW_LABEL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FLAG_RANK = { green: 0, amber: 1, red: 2 };
export const worseFlag = (a, b) => (FLAG_RANK[b] > FLAG_RANK[a] ? b : a);
export const flagRank = (flag) => FLAG_RANK[flag] ?? 0;

/**
 * Patterns that flag a student whatever the model says. Only days with a
 * record count: a school day with no register neither adds to nor breaks a run.
 */
export function detectPatterns(history, asOf = toISO(new Date())) {
  const byDate = new Map(history.map((r) => [r.date, r.status]));
  const out = [];

  const recorded = schoolDaysBetween(addDays(asOf, -MONTH_DAYS), asOf).filter((d) => byDate.has(d));
  let best = null;
  let runStart = null;
  recorded.forEach((d, i) => {
    if (byDate.get(d) === 'absent') {
      if (runStart === null) runStart = i;
      const days = i - runStart + 1;
      if (!best || days >= best.days) best = { days, from: recorded[runStart], to: d, end: i };
    } else {
      runStart = null;
    }
  });
  if (best && best.days >= PERSISTENT_STREAK_DAYS) {
    out.push({
      kind: 'streak',
      flag: 'red',
      days: best.days,
      from: best.from,
      to: best.to,
      ongoing: best.end === recorded.length - 1,
    });
  }

  const byWeekday = new Map();
  for (const d of schoolDaysBetween(addDays(asOf, -SIX_WEEK_DAYS), asOf)) {
    if (!byDate.has(d)) continue;
    const g = parseISO(d).getDay();
    if (!byWeekday.has(g)) byWeekday.set(g, []);
    byWeekday.get(g).push(byDate.get(d));
  }
  const habits = [];
  for (const [g, statuses] of byWeekday) {
    const last = statuses.slice(-WEEKDAY_LOOKBACK);
    if (last.length < WEEKDAY_HABIT_MISSES) continue;
    const missed = last.filter((st) => st === 'absent').length;
    if (missed >= WEEKDAY_HABIT_MISSES) habits.push({ g, missed, of: last.length });
  }
  // Missing most days of the week is general absence, not a weekday habit.
  if (habits.length >= 1 && habits.length <= 2) {
    habits.sort((a, b) => b.missed / b.of - a.missed / a.of);
    const h = habits[0];
    out.push({ kind: 'weekday', flag: 'amber', weekday: DOW_LABEL[h.g], missed: h.missed, of: h.of });
  }

  return out;
}

const sigmoid = (x) => 1 / (1 + Math.exp(-x));

function walkTree(tree, featureVector) {
  let i = 0;
  while (!tree.isLeaf[i]) {
    const v = featureVector[tree.feature[i]];
    const goLeft = v == null || Number.isNaN(v) ? tree.missingLeft[i] : v <= tree.threshold[i];
    i = goLeft ? tree.left[i] : tree.right[i];
  }
  return tree.value[i];
}

export function predictMlProbability(orderedFeatures) {
  let raw = mlModel.baseline;
  for (const tree of mlModel.trees) raw += walkTree(tree, orderedFeatures);
  return sigmoid(raw);
}

export function scoreRiskFromFeatures(allFeatures) {
  const ordered = mlModel.features.map((name) => {
    const v = allFeatures[name];
    return v == null || Number.isNaN(v) ? null : v;
  });
  const dropoutProbability = clip01(predictMlProbability(ordered));
  const flag =
    dropoutProbability >= mlModel.redThreshold
      ? 'red'
      : dropoutProbability >= mlModel.amberThreshold
        ? 'amber'
        : 'green';
  return { score: dropoutProbability, flag, dropoutProbability, overridden: false };
}

/** Returns null when there is not enough history to assess. */
export function assessStudent(history, asOf = toISO(new Date())) {
  if (!isAssessable(history)) return null;
  const features = computeFeatures(history, asOf);
  const extra = computeMlExtraFeatures(history, asOf);
  const ml = scoreRiskFromFeatures({ ...features, ...extra });
  const patterns = detectPatterns(history, asOf);
  const flag = patterns.reduce((f, pt) => worseFlag(f, pt.flag), ml.flag);
  return { features: { ...features, ...extra }, ...ml, flag, mlFlag: ml.flag, overridden: flag !== ml.flag, patterns };
}
