// Demo roster.
import { openDatabase } from './index.js';
import { config } from '../config.js';
import { upsertCard } from './repository.js';
import { hashPassword } from '../auth/systemAdminAuth.js';

export const DEMO_SCHOOL = {
  school_id: 'school-kibera-001',
  name: 'Kibera Secondary School',
  county: 'Nairobi',
};

// Schools that registered and are waiting for a system admin, so the approval
// queue has something in it on a fresh database. Fixed IDs keep a re-seed safe.
export const PENDING_SCHOOLS = [
  {
    school_id: 'school-demo-pending-001',
    name: 'Kisumu Day Secondary School',
    county: 'Kisumu',
    admin_name: 'Grace Achieng',
    admin_email: 'g.achieng@kisumuday.ac.ke',
    admin_phone: '0712345678',
  },
  {
    school_id: 'school-demo-pending-002',
    name: 'Nyeri High School',
    county: 'Nyeri',
    admin_name: 'Peter Mwangi',
    admin_email: 'p.mwangi@nyerihigh.ac.ke',
    admin_phone: '0722123456',
  },
];

// Demo sign-ins, one per role, so a fresh database can be tried straight away.
// Every demo account uses DEMO_PASSWORD. Only for local demos.
export const DEMO_PASSWORD = 'demo1234';
export const DEMO_USERS = [
  { email: 'admin@kibera.ac.ke', full_name: 'Esther Wanjiru', job_title: 'Principal', role: 'admin', school_id: 'school-kibera-001' },
  { email: 'teacher@kibera.ac.ke', full_name: 'Ms. Otieno', job_title: 'Class teacher, Form 3 B', role: 'teacher', school_id: 'school-kibera-001' },
  { email: 'hetvi.barot@strathmore.edu', full_name: 'Hetvi Barot', job_title: 'School admin', role: 'admin', school_id: 'school-kibera-001' },
  { email: 'g.achieng@kisumuday.ac.ke', full_name: 'Grace Achieng', job_title: 'Principal', role: 'admin', school_id: 'school-demo-pending-001' },
  { email: 'p.mwangi@nyerihigh.ac.ke', full_name: 'Peter Mwangi', job_title: 'Deputy Principal', role: 'admin', school_id: 'school-demo-pending-002' },
];

export const DEMO_CLASS = {
  class_group_id: 'class-form3b-001',
  school_id: DEMO_SCHOOL.school_id,
  grade: 'Form 3',
  stream: 'B',
  academic_year: 2026,
};

// 4-byte hex UIDs, like a MIFARE Classic card. C0FFEE99 is deliberately
// unregistered, to test an unknown card.
export const DEMO_STUDENTS = [
  { student_id: 'stu-form3b-001', admission_no: '3B/001', full_name: 'Amina Wanjiru',   card_uid: '04A1B2C3' },
  { student_id: 'stu-form3b-002', admission_no: '3B/002', full_name: 'Brian Kamau',     card_uid: '04D4E5F6' },
  { student_id: 'stu-form3b-003', admission_no: '3B/003', full_name: 'Daniel Mutua',    card_uid: '0417A8B9' },
  { student_id: 'stu-form3b-004', admission_no: '3B/004', full_name: 'Faith Achieng',   card_uid: '04C2D3E4' },
  { student_id: 'stu-form3b-005', admission_no: '3B/005', full_name: 'Grace Muthoni',   card_uid: '0455667788' },
  { student_id: 'stu-form3b-006', admission_no: '3B/006', full_name: 'Jack Otieno',     card_uid: '01020304' },
  { student_id: 'stu-form3b-007', admission_no: '3B/007', full_name: 'Kevin Odhiambo',  card_uid: '11223344' },
  { student_id: 'stu-form3b-008', admission_no: '3B/008', full_name: 'Lydia Chebet',    card_uid: '55667788' },
  { student_id: 'stu-form3b-009', admission_no: '3B/009', full_name: 'Moses Kipchoge',  card_uid: 'AABBCCDD' },
  { student_id: 'stu-form3b-010', admission_no: '3B/010', full_name: 'Naomi Waweru',    card_uid: '04112233' },
].map((s) => ({ ...s, class_group_id: DEMO_CLASS.class_group_id, enrolled_at: '2026-01-06' }));


/** Safe to re-run. Does not touch attendance or the sync queue. */
export function seed(db) {
  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO schools (school_id, name, county) VALUES (@school_id, @name, @county)
       ON CONFLICT(school_id) DO UPDATE SET name = excluded.name, county = excluded.county`
    ).run(DEMO_SCHOOL);

    // Only inserted, never updated: once a demo school is approved or rejected
    // a re-seed leaves that decision alone.
    const insertPending = db.prepare(
      `INSERT INTO schools (school_id, name, county, status, admin_name, admin_email, admin_phone)
       VALUES (@school_id, @name, @county, 'pending', @admin_name, @admin_email, @admin_phone)
       ON CONFLICT(school_id) DO NOTHING`
    );
    for (const school of PENDING_SCHOOLS) insertPending.run(school);

    // Inserted once; a re-seed never resets a password someone changed, or
    // brings back a disabled account whose email was freed.
    const insertUser = db.prepare(
      `INSERT INTO users (user_id, email, full_name, job_title, role, school_id, password_hash)
       VALUES (@user_id, @email, @full_name, @job_title, @role, @school_id, @password_hash)
       ON CONFLICT DO NOTHING`
    );
    const passwordHash = hashPassword(DEMO_PASSWORD);
    for (const user of DEMO_USERS) {
      insertUser.run({ ...user, user_id: `user-demo-${user.email.split('@')[0]}-${user.school_id}`, password_hash: passwordHash });
    }

    // The system admin's school card shows who runs each school; fill it in
    // for the demo school, which was never registered through the form.
    const kiberaAdmin = DEMO_USERS.find((u) => u.school_id === DEMO_SCHOOL.school_id && u.role === 'admin');
    db.prepare(
      `UPDATE schools SET admin_name = @full_name, admin_email = @email
        WHERE school_id = @school_id AND admin_email IS NULL`
    ).run(kiberaAdmin);

    db.prepare(
      `INSERT INTO class_groups (class_group_id, school_id, grade, stream, academic_year)
       VALUES (@class_group_id, @school_id, @grade, @stream, @academic_year)
       ON CONFLICT(class_group_id) DO UPDATE SET
         grade = excluded.grade, stream = excluded.stream, academic_year = excluded.academic_year`
    ).run(DEMO_CLASS);

    // The demo class belongs to the demo teacher, so signing in as them shows it.
    const kiberaTeacher = DEMO_USERS.find((u) => u.school_id === DEMO_SCHOOL.school_id && u.role === 'teacher');
    db.prepare(
      `UPDATE class_groups
          SET teacher_user_id = (SELECT user_id FROM users WHERE email = @email), teacher_name = @full_name
        WHERE class_group_id = @class_group_id AND teacher_user_id IS NULL`
    ).run({ email: kiberaTeacher.email, full_name: kiberaTeacher.full_name, class_group_id: DEMO_CLASS.class_group_id });

    const upsertStudent = db.prepare(
      `INSERT INTO students (student_id, class_group_id, admission_no, full_name, enrolled_at)
       VALUES (@student_id, @class_group_id, @admission_no, @full_name, @enrolled_at)
       ON CONFLICT(student_id) DO UPDATE SET
         admission_no = excluded.admission_no, full_name = excluded.full_name`
    );

    for (const s of DEMO_STUDENTS) {
      upsertStudent.run(s);
      upsertCard(db, { cardUid: s.card_uid, studentId: s.student_id });
    }
  });
  tx();

  return {
    school: DEMO_SCHOOL.school_id,
    pendingSchools: PENDING_SCHOOLS.length,
    users: DEMO_USERS.map((u) => `${u.email} (${u.role})`),
    classGroup: DEMO_CLASS.class_group_id,
    students: DEMO_STUDENTS.length,
  };
}

export const DEMO_CARD_UIDS = DEMO_STUDENTS.map((s) => s.card_uid);

/**
 * Delete the demo schools and, through ON DELETE CASCADE, their accounts,
 * classes, students, cards and attendance. Schools that registered for real
 * are untouched. Safe to re-run.
 *
 * @returns {number} demo schools removed
 */
export function removeDemoData(db) {
  const ids = [DEMO_SCHOOL.school_id, ...PENDING_SCHOOLS.map((s) => s.school_id)];
  const remove = db.prepare('DELETE FROM schools WHERE school_id = ?');
  return db.transaction(() => ids.reduce((n, id) => n + remove.run(id).changes, 0))();
}

// Run directly: node src/db/seed.js
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('seed.js')) {
  const db = openDatabase();
  const result = seed(db);
  console.log(`Seeded ${config.dbPath}`);
  console.log(result);
  db.close();
}
