import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveRefresh } from '../../lib/liveUpdates';
import { useAuth } from '../../auth/AuthContext';
import {
  getStudents, getSchoolClasses, enrolStudent, importStudents, updateStudent, reissueCard, importAttendance,
} from '../../services/adminService';
import { studentsFromCsv, STUDENT_CSV_TEMPLATE, attendanceFromCsv } from '../../lib/csv';
import { generateDemoAttendance, attendanceCsv, demoAnswerKeyCsv } from '../../lib/demoAttendance';
import { dayInfo } from '../../lib/schoolCalendar';
import { toISO } from '../../lib/riskModel';
import { features } from '../../lib/features';
import { showToast } from '../../lib/toast';
import ConfirmDialog from '../ConfirmDialog';
import Drawer from './Drawer';
import { SearchIcon, UsersIcon, CalendarIcon, CheckCircleIcon, ArrowRightIcon } from '../icons';

const classLabel = (c) => [c.grade, c.stream].filter(Boolean).join(' ') || 'Class';
const KENYAN_PHONE = /^(\+254|0)[17]\d{8}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A file's text. FileReader as well, for older phone browsers without Blob.text(). */
const readText = (file) => (typeof file.text === 'function' ? file.text() : new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result ?? ''));
  reader.onerror = () => reject(reader.error);
  reader.readAsText(file);
}));

/**
 * The school's students. Only the school admin adds, edits, moves and removes
 * them; each class's teacher gets the list on their phone. Every new student
 * gets a card number, printed on their ID card as a barcode and QR code.
 */
export default function AdminStudents({ onPrintCards }) {
  const { user } = useAuth();
  const schoolId = user?.schoolId;
  const [classes, setClasses] = useState(null);
  const [students, setStudents] = useState(null);
  const [classId, setClassId] = useState('');
  const [query, setQuery] = useState('');
  const [showRemoved, setShowRemoved] = useState(false);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // a student, or {} for a new one
  const [importing, setImporting] = useState(false);
  const [importingAttendance, setImportingAttendance] = useState(false);

  const load = useCallback(async () => {
    if (!schoolId) return;
    try {
      const [cls, list] = await Promise.all([
        getSchoolClasses(schoolId),
        getStudents(schoolId, { includeInactive: true }),
      ]);
      setClasses(cls);
      setStudents(list);
      setError(null);
    } catch (err) {
      setError(err.message ?? 'Could not load the students');
    }
  }, [schoolId]);
  useEffect(() => { load(); }, [load]);
  // Another tab saved something, or this tab was opened again: show the latest.
  useLiveRefresh(load);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (students ?? []).filter((s) => (showRemoved ? !s.active : s.active)
      && (!classId || s.classGroupId === classId)
      && (!q || s.fullName.toLowerCase().includes(q) || (s.admissionNo ?? '').toLowerCase().includes(q) || (s.cardUid ?? '').toLowerCase().includes(q)));
  }, [students, classId, query, showRemoved]);

  const activeCount = (students ?? []).filter((s) => s.active).length;
  const removedCount = (students ?? []).length - activeCount;
  const currentClass = classes?.find((c) => c.classGroupId === classId);
  const noClasses = classes && classes.length === 0;

  function printCards() {
    const list = visible.filter((s) => s.active);
    onPrintCards(list, currentClass ? `ID cards: ${classLabel(currentClass)}` : 'ID cards: all students');
  }

  return (
    <div className="ad-page ad-console">
      <div className="sys-pagehead">
        <div>
          <h1 className="sys-pagehead__title">Students</h1>
          {students && (
            <p className="sys-pagehead__sub">
              {activeCount} enrolled{removedCount > 0 ? ` · ${removedCount} removed` : ''}. Teachers see their class lists on their phones.
            </p>
          )}
        </div>
        <div className="sys-pagehead__actions">
          {features.attendanceImport && (
            <button type="button" className="sys-btn sys-btn--secondary" onClick={() => setImportingAttendance(true)} disabled={!classes || noClasses}>Import attendance</button>
          )}
          <button type="button" className="sys-btn sys-btn--secondary" onClick={() => setImporting(true)} disabled={!classes || noClasses}>Import from CSV</button>
          <button type="button" className="sys-btn sys-btn--primary" onClick={() => setEditing({})} disabled={!classes || noClasses}>Add student</button>
        </div>
      </div>

      {error && <div className="sys-banner sys-banner--error" role="alert">{error} <button type="button" className="sys-linkbtn" onClick={load}>Try again</button></div>}
      {noClasses && <div className="sys-banner sys-banner--info">Create a class first (Classes page). Students are enrolled into a class.</div>}

      <section className="sys-panel">
        <div className="sys-toolbar">
          <div className="sys-toolbar__left">
            <select className="sys-select" value={classId} onChange={(e) => setClassId(e.target.value)} aria-label="Class">
              <option value="">All classes</option>
              {(classes ?? []).map((c) => <option key={c.classGroupId} value={c.classGroupId}>{classLabel(c)}</option>)}
            </select>
            <label className="sys-search">
              <SearchIcon size={14} />
              <input type="search" placeholder="Search name, admission or card no." aria-label="Search students" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
          </div>
          <div className="sys-toolbar__right">
            {removedCount > 0 && (
              <label className="sys-check">
                <input type="checkbox" checked={showRemoved} onChange={(e) => setShowRemoved(e.target.checked)} /> Show removed
              </label>
            )}
            <button type="button" className="sys-btn sys-btn--secondary sys-btn--sm" onClick={printCards} disabled={showRemoved || visible.length === 0}>
              Print ID cards{visible.length > 0 && !showRemoved ? ` (${visible.length})` : ''}
            </button>
          </div>
        </div>

        <table className="sys-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Adm. no.</th>
              <th>Class</th>
              <th>Guardian</th>
              <th>Card no.</th>
              <th className="sys-table__actions"><span className="sa-visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {!students && !error && <tr><td colSpan={6} className="sys-table__empty" role="status">Loading students…</td></tr>}
            {students && visible.length === 0 && (
              <tr>
                <td colSpan={6} className="sys-table__empty">
                  {query.trim() ? `No students match “${query.trim()}”.`
                    : showRemoved ? 'No removed students here.'
                      : currentClass ? `No students in ${classLabel(currentClass)} yet. Add them one by one or import a CSV.`
                        : 'No students yet. Add them one by one or import a class list from a CSV file.'}
                </td>
              </tr>
            )}
            {visible.map((s) => (
              <tr key={s.studentId} onClick={() => setEditing(s)}>
                <td data-label="Name">
                  <button type="button" className="sys-table__name" onClick={(e) => { e.stopPropagation(); setEditing(s); }}>{s.fullName}</button>
                </td>
                <td data-label="Adm. no.">{s.admissionNo || <span className="sys-muted">-</span>}</td>
                <td data-label="Class">{s.className}</td>
                <td data-label="Guardian">
                  {s.guardianPhone || <span className="sys-muted">-</span>}
                  {s.guardianEmail && <div className="sys-table__sub">{s.guardianEmail}</div>}
                </td>
                <td data-label="Card no." className="sys-mono">{s.cardUid ?? <span className="sys-muted">none</span>}</td>
                <td className="sys-table__actions">
                  <button type="button" className="sys-btn sys-btn--secondary sys-btn--sm" onClick={(e) => { e.stopPropagation(); setEditing(s); }}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {editing && (
        <StudentDrawer
          key={`${editing.studentId ?? 'new'}-${editing.cardUid ?? ''}`}
          student={editing.studentId ? editing : null}
          classes={classes ?? []}
          defaultClassId={classId || classes?.[0]?.classGroupId}
          onClose={() => setEditing(null)}
          onPrintCard={(s) => onPrintCards([s], `ID card: ${s.fullName}`)}
          onSaved={async (saved, message) => {
            showToast(message);
            await load();
            // Stays open only after a new card, to show the new number.
            setEditing(saved ?? null);
          }}
        />
      )}

      {importing && (
        <ImportDialog
          classes={classes ?? []}
          defaultClassId={classId || classes?.[0]?.classGroupId}
          onClose={() => setImporting(false)}
          onImported={async (created, cls) => {
            setImporting(false);
            showToast(`${created.length} student${created.length === 1 ? '' : 's'} added to ${classLabel(cls)}`);
            setClassId(cls.classGroupId);
            await load();
          }}
        />
      )}

      {importingAttendance && (
        <AttendanceImportDialog
          classes={classes ?? []}
          defaultClassId={classId || classes?.[0]?.classGroupId}
          onClose={() => setImportingAttendance(false)}
          onImported={async (result, cls) => {
            setImportingAttendance(false);
            const parts = [`${result.inserted} day${result.inserted === 1 ? '' : 's'} of attendance added to ${classLabel(cls)}`];
            if (result.enrolled) parts.push(`${result.enrolled} new student${result.enrolled === 1 ? '' : 's'}`);
            if (result.skipped) parts.push(`${result.skipped} already marked, kept as they were`);
            showToast(parts.join(' · '));
            setClassId(cls.classGroupId);
            await load();
          }}
        />
      )}
    </div>
  );
}

/**
 * Add a student, or edit one, in a dialog box like the class one: their
 * details grouped together, the guardian's contacts, the ID card, and Remove
 * in the footer. Saving an edit asks "are you sure?" with the list of changes.
 */
export function StudentDrawer({ student, classes, defaultClassId, onClose, onSaved, onPrintCard }) {
  const isNew = !student;
  const [form, setForm] = useState(() => ({
    fullName: student?.fullName ?? '',
    admissionNo: student?.admissionNo ?? '',
    classGroupId: student?.classGroupId ?? defaultClassId ?? '',
    guardianPhone: student?.guardianPhone ?? '',
    guardianEmail: student?.guardianEmail ?? '',
  }));
  const [problems, setProblems] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'save' | 'remove' | 'restore' | 'card'

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const phone = form.guardianPhone.replace(/[\s-]/g, '');
  const className = (id) => {
    const c = classes.find((x) => x.classGroupId === id);
    return c ? classLabel(c) : 'No class';
  };

  // What an edit changes, for the patch and for the "are you sure?" list.
  const changes = useMemo(() => {
    if (isNew) return [];
    const list = [];
    const add = (key, label, from, to, value) => list.push({ key, label, from: from || 'None', to: to || 'None', value });
    if (form.fullName.trim() !== student.fullName) add('fullName', 'Name', student.fullName, form.fullName.trim(), form.fullName.trim());
    if (form.admissionNo.trim() !== (student.admissionNo ?? '')) add('admissionNo', 'Adm. no.', student.admissionNo, form.admissionNo.trim(), form.admissionNo.trim());
    if (form.classGroupId !== student.classGroupId) add('classGroupId', 'Class', student.className, className(form.classGroupId), form.classGroupId);
    if (phone !== (student.guardianPhone ?? '')) add('guardianPhone', 'Guardian phone', student.guardianPhone, phone, phone || null);
    if (form.guardianEmail.trim() !== (student.guardianEmail ?? '')) {
      add('guardianEmail', 'Guardian email', student.guardianEmail, form.guardianEmail.trim(), form.guardianEmail.trim() || null);
    }
    return list;
  }, [isNew, student, form, phone]); // eslint-disable-line react-hooks/exhaustive-deps

  function check() {
    const p = {};
    if (form.fullName.trim().length < 2) p.fullName = 'Enter the student’s full name.';
    if (!form.classGroupId) p.classGroupId = 'Choose a class.';
    if (phone && !KENYAN_PHONE.test(phone)) p.guardianPhone = 'A Kenyan mobile number, like 0712 345 678.';
    if (form.guardianEmail.trim() && !EMAIL.test(form.guardianEmail.trim())) p.guardianEmail = 'Enter a valid email, or leave it empty.';
    setProblems(p);
    return Object.keys(p).length === 0;
  }

  async function submit() {
    setError(null);
    if (!check()) return;
    if (!isNew) {
      if (changes.length > 0) setConfirm('save');
      return;
    }
    setBusy(true);
    try {
      const created = await enrolStudent(form.classGroupId, { ...form, guardianPhone: phone });
      await onSaved(null, `${created.fullName} enrolled in ${created.className}, card ${created.cardUid}`);
    } catch (err) {
      setError(err.message ?? 'Could not save');
      setBusy(false);
    }
  }

  async function runConfirmed() {
    setBusy(true);
    setError(null);
    try {
      if (confirm === 'save') {
        const patch = Object.fromEntries(changes.map((c) => [c.key, c.value]));
        const updated = await updateStudent(student.studentId, patch);
        setConfirm(null);
        await onSaved(null, patch.classGroupId ? `${updated.fullName} moved to ${updated.className}` : `${updated.fullName} saved`);
      } else if (confirm === 'remove') {
        await updateStudent(student.studentId, { active: false });
        setConfirm(null);
        await onSaved(null, `${student.fullName} removed. Their attendance history is kept.`);
      } else if (confirm === 'restore') {
        const restored = await updateStudent(student.studentId, { active: true });
        setConfirm(null);
        await onSaved(null, `${student.fullName} is back in ${restored.className}`);
      } else {
        const updated = await reissueCard(student.studentId);
        setConfirm(null);
        await onSaved(updated, `New card number for ${updated.fullName}: ${updated.cardUid}`);
        setBusy(false);
      }
    } catch (err) {
      setConfirm(null);
      setError(err.message ?? 'Could not save');
      setBusy(false);
    }
  }

  const removed = student && !student.active;
  const field = (name, label, props = {}, optional = false) => (
    <div className={`sys-field${problems[name] ? ' sys-field--error' : ''}`}>
      <label className="sys-field__label" htmlFor={`st-${name}`}>{label}{optional && <span className="sys-muted"> (optional)</span>}</label>
      <input id={`st-${name}`} className="sys-input" value={form[name]} onChange={set(name)} disabled={busy || removed} autoComplete="off" {...props} />
      {problems[name] && <p className="sys-field__error">{problems[name]}</p>}
    </div>
  );

  const subtitle = isNew
    ? 'A card number is issued when you add them.'
    : removed
      ? 'Removed from the school'
      : [student.className, student.admissionNo && `Adm. ${student.admissionNo}`].filter(Boolean).join(' · ');

  return (
    <Drawer
      title={isNew ? 'Add student' : student.fullName}
      subtitle={subtitle}
      onClose={onClose}
      busy={busy}
      footerStart={!isNew && !removed && (
        <button type="button" className="sys-btn sys-btn--danger-text" onClick={() => setConfirm('remove')} disabled={busy}>Remove student</button>
      )}
      footer={removed ? (
        <>
          <button type="button" className="sys-btn sys-btn--secondary" onClick={onClose} disabled={busy}>Close</button>
          <button type="button" className="sys-btn sys-btn--primary" onClick={() => setConfirm('restore')} disabled={busy}>Restore student</button>
        </>
      ) : (
        <>
          <button type="button" className="sys-btn sys-btn--secondary" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" form="student-form" className="sys-btn sys-btn--primary" disabled={busy || (!isNew && changes.length === 0)}>
            {busy && !confirm ? 'Saving…' : isNew ? 'Add student' : 'Save changes'}
          </button>
        </>
      )}
    >
      {error && <div className="sys-banner sys-banner--error" role="alert">{error}</div>}
      {removed && <div className="sys-banner sys-banner--info">This student has left the school. Their attendance history is kept; restore them to make changes.</div>}

      <form id="student-form" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
        <div className="ad-formpanel">
          {field('fullName', 'Full name', { autoFocus: true })}
          <div className="ad-form2">
            {field('admissionNo', 'Admission number', {}, true)}
            <div className={`sys-field${problems.classGroupId ? ' sys-field--error' : ''}`}>
              <label className="sys-field__label" htmlFor="st-class">Class</label>
              <select id="st-class" className="sys-input" value={form.classGroupId} onChange={set('classGroupId')} disabled={busy || removed}>
                <option value="">Select class</option>
                {classes.map((c) => <option key={c.classGroupId} value={c.classGroupId}>{classLabel(c)}</option>)}
              </select>
              {problems.classGroupId && <p className="sys-field__error">{problems.classGroupId}</p>}
            </div>
          </div>
          {!isNew && form.classGroupId !== student.classGroupId && (
            <p className="ad-formpanel__note">Saving moves {student.fullName.split(' ')[0]} to {className(form.classGroupId)}. Their attendance history moves with them.</p>
          )}
        </div>

        <h3 className="ad-formsection">Guardian</h3>
        <div className="ad-form2">
          {field('guardianPhone', 'Phone', { type: 'tel', inputMode: 'tel', placeholder: '07XX XXX XXX' }, true)}
          {field('guardianEmail', 'Email', { type: 'email', inputMode: 'email' }, true)}
        </div>
      </form>

      {!isNew && !removed && (
        <>
          <h3 className="ad-formsection">ID card</h3>
          <div className="ad-cardrow">
            <span className="ad-cardrow__number sys-mono">{student.cardUid ?? 'No card'}</span>
            <span className="ad-cardrow__actions">
              <button type="button" className="sys-btn sys-btn--secondary sys-btn--sm" onClick={() => onPrintCard(student)} disabled={busy || !student.cardUid}>Print card</button>
              <button type="button" className="sys-btn sys-btn--secondary sys-btn--sm" onClick={() => setConfirm('card')} disabled={busy}>Lost card: new number</button>
            </span>
          </div>
        </>
      )}

      {confirm === 'save' && (
        <ConfirmDialog
          tone="primary"
          Icon={CheckCircleIcon}
          title={`Save changes to ${student.fullName}?`}
          body={changes.some((c) => c.key === 'classGroupId') ? 'Their attendance history moves with them.' : 'Nothing else about them changes.'}
          confirmLabel="Yes, save changes"
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={runConfirmed}
        >
          <ul className="ad-changes">
            {changes.map((c) => (
              <li key={c.key}>
                <span className="ad-changes__label">{c.label}</span>
                <span className="ad-changes__from">{c.from}</span>
                <ArrowRightIcon size={13} aria-hidden="true" />
                <b>{c.to}</b>
              </li>
            ))}
          </ul>
        </ConfirmDialog>
      )}

      {confirm && confirm !== 'save' && (
        <ConfirmDialog
          tone={confirm === 'remove' ? 'danger' : 'primary'}
          title={{
            remove: `Remove ${student.fullName}?`,
            restore: `Restore ${student.fullName}?`,
            card: `Give ${student.fullName} a new card number?`,
          }[confirm]}
          body={{
            remove: `They will disappear from ${student.className}'s register on the teacher's phone. Their attendance history is kept and you can restore them.`,
            restore: `They go back into ${student.className}.`,
            card: `The old card (${student.cardUid}) stops working at once. Print and laminate the new card.`,
          }[confirm]}
          confirmLabel={{ remove: 'Yes, remove', restore: 'Yes, restore', card: 'Issue new number' }[confirm]}
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={runConfirmed}
        />
      )}
    </Drawer>
  );
}

/** Import a class list. `fixedClass` (from the Classes page) imports into that class, with no class picker. */
export function ImportDialog({ classes, defaultClassId, fixedClass = null, onClose, onImported }) {
  const [classGroupId, setClassGroupId] = useState(fixedClass?.classGroupId ?? defaultClassId ?? '');
  const [parsed, setParsed] = useState(null); // { fileName, students, problems }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function readFile(file) {
    setError(null);
    if (!file) return setParsed(null);
    if (/\.xlsx?$/i.test(file.name)) {
      setParsed(null);
      return setError('That is an Excel file. In Excel, choose File > Save As > CSV, then pick the .csv file here.');
    }
    const result = studentsFromCsv(await readText(file));
    setParsed({ fileName: file.name, ...result });
    return undefined;
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const created = await importStudents(classGroupId, parsed.students);
      onImported(created, fixedClass ?? classes.find((c) => c.classGroupId === classGroupId));
    } catch (err) {
      setError(err.message ?? 'Could not import the students');
      setBusy(false);
    }
  }

  const templateHref = `data:text/csv;charset=utf-8,${encodeURIComponent(STUDENT_CSV_TEMPLATE)}`;
  return (
    <ConfirmDialog
      tone="primary"
      Icon={UsersIcon}
      title={fixedClass ? `Import students into ${classLabel(fixedClass)}` : 'Import students from a CSV file'}
      body="One student per row. The first row must be headings: Name, and optionally Admission No, Guardian Phone and Guardian Email. Nothing is saved if any row has a problem."
      confirmLabel={parsed?.students.length ? `Add ${parsed.students.length} student${parsed.students.length === 1 ? '' : 's'}` : 'Add students'}
      confirmDisabled={!classGroupId || !parsed || parsed.students.length === 0 || parsed.problems.length > 0}
      busy={busy}
      error={error}
      onCancel={onClose}
      onConfirm={save}
    >
      {!fixedClass && (
        <div className="sa-field">
          <label className="sa-field__label" htmlFor="imp-class">Class</label>
          <select id="imp-class" className="sa-field__input sa-field__input--line" value={classGroupId} onChange={(e) => setClassGroupId(e.target.value)} disabled={busy}>
            {classes.map((c) => <option key={c.classGroupId} value={c.classGroupId}>{classLabel(c)}</option>)}
          </select>
        </div>
      )}
      <div className="sa-field">
        <label className="sa-field__label" htmlFor="imp-file">CSV file</label>
        <input id="imp-file" type="file" accept=".csv,text/csv" onChange={(e) => readFile(e.target.files?.[0])} disabled={busy} />
        <p className="sys-note"><a href={templateHref} download="students-template.csv">Download a template</a></p>
      </div>
      {parsed && parsed.problems.length > 0 && (
        <div className="sa-alert sa-alert--error sa-alert--compact" role="alert">
          <div>
            <b>Fix these rows in the file, then choose it again:</b>
            <ul className="sys-problems">{parsed.problems.slice(0, 8).map((p) => <li key={p}>{p}</li>)}</ul>
            {parsed.problems.length > 8 && <div>…and {parsed.problems.length - 8} more.</div>}
          </div>
        </div>
      )}
      {parsed && parsed.problems.length === 0 && parsed.students.length > 0 && (
        <p className="sys-note">
          {parsed.students.length} student{parsed.students.length === 1 ? '' : 's'} found in {parsed.fileName}, starting with{' '}
          {parsed.students.slice(0, 3).map((s) => s.fullName).join(', ')}.
        </p>
      )}
    </ConfirmDialog>
  );
}

const downloadHref = (csv) => `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;

/**
 * Demo tool: load past attendance from a CSV (one row per student per day),
 * so the risk flags have history to work with. Students not yet in the
 * school are enrolled into the chosen class. Days already marked are kept.
 */
export function AttendanceImportDialog({ classes, defaultClassId, fixedClass = null, onClose, onImported }) {
  const [classGroupId, setClassGroupId] = useState(fixedClass?.classGroupId ?? defaultClassId ?? '');
  const [parsed, setParsed] = useState(null); // { fileName, rows, problems, students }
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);

  // Built when the dialog opens, so the sample always runs up to yesterday.
  const sample = useMemo(() => {
    const today = toISO(new Date());
    const rows = generateDemoAttendance({ today, isSchoolDay: (d) => dayInfo(d).kind === 'school' });
    return { href: downloadHref(attendanceCsv(rows)), keyHref: downloadHref(demoAnswerKeyCsv()), name: `sample-attendance-${today}.csv` };
  }, []);

  async function readFile(file) {
    setError(null);
    if (!file) return setParsed(null);
    if (/\.xlsx?$/i.test(file.name)) {
      setParsed(null);
      return setError('That is an Excel file. In Excel, choose File > Save As > CSV, then pick the .csv file here.');
    }
    setParsed({ fileName: file.name, ...attendanceFromCsv(await readText(file)) });
    return undefined;
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const result = await importAttendance(classGroupId, parsed.rows, { onProgress: (done, total) => setProgress({ done, total }) });
      onImported(result, classes.find((c) => c.classGroupId === classGroupId));
    } catch (err) {
      setError(`${err.message ?? 'Could not import the attendance'}. Fix the file and import it again: days already saved are skipped.`);
      setBusy(false);
      setProgress(null);
    }
  }

  const count = parsed?.rows.length ?? 0;
  const dates = parsed?.rows.map((r) => r.date).sort() ?? [];
  return (
    <ConfirmDialog
      tone="primary"
      Icon={CalendarIcon}
      title="Import past attendance"
      body="For demos and testing: loads earlier registers from a CSV so the risk flags have history to work with. One row per student per day, with Admission No, Name, Date and Status (present or absent), and optionally an Absence Reason. Students not in the school yet are added to this class. Days already marked are kept as they are."
      confirmLabel={progress ? `Saving ${progress.done} of ${progress.total}…` : count ? `Add ${count} row${count === 1 ? '' : 's'}` : 'Add attendance'}
      confirmDisabled={!classGroupId || !parsed || count === 0 || parsed.problems.length > 0}
      busy={busy}
      error={error}
      onCancel={onClose}
      onConfirm={save}
    >
      {!fixedClass && (
        <div className="sa-field">
          <label className="sa-field__label" htmlFor="att-class">Class</label>
          <select id="att-class" className="sa-field__input sa-field__input--line" value={classGroupId} onChange={(e) => setClassGroupId(e.target.value)} disabled={busy}>
            {classes.map((c) => <option key={c.classGroupId} value={c.classGroupId}>{classLabel(c)}</option>)}
          </select>
        </div>
      )}
      <div className="sa-field">
        <label className="sa-field__label" htmlFor="att-file">CSV file</label>
        <input id="att-file" type="file" accept=".csv,text/csv" onChange={(e) => readFile(e.target.files?.[0])} disabled={busy} />
        <p className="sys-note">
          <a href={sample.href} download={sample.name}>Download sample data</a> (21 students, about six months up to yesterday)
          {' · '}<a href={sample.keyHref} download="sample-attendance-answer-key.csv">what each should be flagged</a>
        </p>
      </div>
      {parsed && parsed.problems.length > 0 && (
        <div className="sa-alert sa-alert--error sa-alert--compact" role="alert">
          <div>
            <b>Fix these rows in the file, then choose it again:</b>
            <ul className="sys-problems">{parsed.problems.slice(0, 8).map((p) => <li key={p}>{p}</li>)}</ul>
            {parsed.problems.length > 8 && <div>…and {parsed.problems.length - 8} more.</div>}
          </div>
        </div>
      )}
      {parsed && parsed.problems.length === 0 && count > 0 && (
        <p className="sys-note">
          {count} row{count === 1 ? '' : 's'} for {parsed.students} student{parsed.students === 1 ? '' : 's'} in {parsed.fileName}, {dates[0]} to {dates[dates.length - 1]}.
        </p>
      )}
    </ConfirmDialog>
  );
}
