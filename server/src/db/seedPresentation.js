/**
 * The past register for the Angaza walkthrough.
 *
 * In the walkthrough a new school (Mathare North Secondary) applies live, is
 * approved, and its principal sets up Form 2 East. She then brings in the
 * class's paper register from this term, typed up as a CSV, through
 * Students > Import past attendance. That one file enrols the class and gives
 * it its history.
 *
 * The story student is Amani Njeri (2E/005). She was fine most of the term,
 * but has missed three of the last four Mondays and the last four school days
 * in a row. The model on its own is unsure about her; the four-day streak rule
 * escalates her to red, and the Monday habit shows as a second pattern.
 *
 * The file has to reach yesterday (a school day with no mark counts as an
 * absence), so generate it on the morning of the walkthrough. Today is left
 * out for the live register. Risk is scored from history before today, so
 * today's register does not change anyone's flag until tomorrow.
 *
 * Run: npm run presentation:register   (writes docs/presentation/form-2-east-register.csv)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { demoSchoolDays } from './seedDemoData.js';

export const STORY_STUDENT = { admissionNo: '2E/005', fullName: 'Amani Njeri' };

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../docs/presentation/form-2-east-register.csv');

const STREAK_DAYS = 4; // the red pattern rule (PERSISTENT_STREAK_DAYS = 4)
const MISSED_MONDAYS = 3; // 3 of the last 4 Mondays makes the weekday habit

const dow = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};
function rng(seedText) {
  let a = [...seedText].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Amani: [status, reason] per school day, oldest first. */
function amani(days) {
  const absent = new Set(days.slice(-STREAK_DAYS));
  days.filter((d) => dow(d) === 1).slice(-MISSED_MONDAYS).forEach((d) => absent.add(d));
  if (days.length > 40) { absent.add(days[12]); absent.add(days[31]); }
  return days.map((d) => (absent.has(d) ? ['absent', 'unknown'] : ['present', '']));
}

// The rest of Form 2 East, so the class looks real: mostly fine, two others worth a look.
const PROFILES = {
  steady: (days, r) => days.map(() => (r() < 0.03 ? ['absent', 'unknown'] : ['present', ''])),
  // Sent home over fees at the start of each month.
  fees: (days, r) => days.map((d) => {
    const day = Number(d.slice(8));
    return day >= 2 && day <= 4 ? ['absent', 'fee'] : r() < 0.03 ? ['absent', 'unknown'] : ['present', ''];
  }),
  // A week off ill early in the term, fine since.
  sick: (days, r) => days.map((d, i) => (i >= 6 && i <= 10 ? ['absent', 'health'] : r() < 0.02 ? ['absent', 'unknown'] : ['present', ''])),
  // Weak all term, about three days in four.
  chronic: (days, r) => days.map(() => (r() < 0.25 ? ['absent', 'unknown'] : ['present', ''])),
};

export const CLASS_LIST = [
  ['2E/001', 'Achieng Odera', 'steady'],
  ['2E/002', 'Baraka Mwangi', 'steady'],
  ['2E/003', 'Cherono Kiplagat', 'steady'],
  ['2E/004', 'Daudi Omondi', 'fees'],
  ['2E/005', 'Amani Njeri', 'story'],
  ['2E/006', 'Faraji Kamau', 'steady'],
  ['2E/007', 'Halima Abdi', 'sick'],
  ['2E/008', 'Imani Wekesa', 'steady'],
  ['2E/009', 'Juma Otieno', 'chronic'],
  ['2E/010', 'Lulu Wanjiku', 'steady'],
  ['2E/011', 'Makena Gitau', 'steady'],
  ['2E/012', 'Neema Atieno', 'steady'],
];

/** Every row of the past register, up to yesterday. */
export function registerRows(today = new Date()) {
  const days = demoSchoolDays(today);
  const rows = [];
  for (const [admissionNo, fullName, profile] of CLASS_LIST) {
    const marks = profile === 'story' ? amani(days) : PROFILES[profile](days, rng(admissionNo));
    days.forEach((date, i) => rows.push({ admissionNo, fullName, date, status: marks[i][0], reason: marks[i][1] }));
  }
  return rows;
}

export function writeRegisterCsv(today = new Date(), out = OUT) {
  const rows = registerRows(today);
  const lines = ['Admission No,Name,Date,Status,Absence Reason', ...rows.map((r) => [r.admissionNo, r.fullName, r.date, r.status, r.reason].join(','))];
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${lines.join('\r\n')}\r\n`);
  return { file: out, students: CLASS_LIST.length, rows: rows.length, from: rows[0]?.date, to: rows.at(-1)?.date };
}

if (process.argv[1]?.endsWith('seedPresentation.js')) {
  console.log(writeRegisterCsv());
}
