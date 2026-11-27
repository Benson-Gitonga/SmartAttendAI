import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveRefresh } from '../../lib/liveUpdates';
import { useAuth } from '../../auth/AuthContext';
import { getSchoolClasses, getTeachers, createClass, updateClass, deleteClass } from '../../services/adminService';
import { showToast } from '../../lib/toast';
import ConfirmDialog from '../ConfirmDialog';
import Drawer from './Drawer';
import AddStudents from './AddStudents';
import { ArrowRightIcon, SearchIcon, CheckCircleIcon } from '../icons';

const GRADES = ['Form 1', 'Form 2', 'Form 3', 'Form 4', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'];
const classLabel = (c) => [c.grade, c.stream].filter(Boolean).join(' ') || 'Class';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : /(s|sh|ch|x)$/.test(word) ? 'es' : 's'}`;

/** Every class in the school: create classes, fix their details and choose who teaches each one. */
export default function AdminClasses({ onOpenClass, onPrintCards }) {
  const { user } = useAuth();
  const schoolId = user?.schoolId;
  const [classes, setClasses] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [drawer, setDrawer] = useState(null); // {} for a new class, or the class being edited
  const [savingId, setSavingId] = useState(null);
  // Adding students to one class: { cls, step: 'choose' | 'one' | 'csv' | 'attendance' }
  const [adding, setAdding] = useState(null);

  const load = useCallback(async () => {
    if (!schoolId) return;
    try {
      const [cls, tch] = await Promise.all([getSchoolClasses(schoolId), getTeachers(schoolId)]);
      setClasses(cls);
      setTeachers(tch.filter((t) => t.status !== 'disabled'));
      setError(null);
    } catch (err) {
      setError(err.message ?? 'Could not load the classes');
    }
  }, [schoolId]);

  useEffect(() => { load(); }, [load]);
  // Another tab saved something, or this tab was opened again: show the latest.
  useLiveRefresh(load);

  async function assign(cls, teacherUserId) {
    setSavingId(cls.classGroupId);
    try {
      const updated = await updateClass(cls.classGroupId, { teacherUserId: teacherUserId || null });
      showToast(updated.teacherName ? `${classLabel(cls)} is now taught by ${updated.teacherName}` : `${classLabel(cls)} has no teacher now`);
      await load();
    } catch (err) {
      showToast(err.message ?? 'Could not change the teacher', { tone: 'error' });
    } finally {
      setSavingId(null);
    }
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (classes ?? []).filter((c) => !q || classLabel(c).toLowerCase().includes(q) || (c.teacherName ?? '').toLowerCase().includes(q));
  }, [classes, query]);

  const studentTotal = (classes ?? []).reduce((n, c) => n + (c.studentCount ?? 0), 0);
  const noTeacher = (classes ?? []).filter((c) => !c.teacherUserId).length;

  return (
    <div className="ad-page ad-console">
      <div className="sys-pagehead">
        <div>
          <h1 className="sys-pagehead__title">Classes</h1>
          <p className="sys-pagehead__sub">
            {classes
              ? <>{plural(classes.length, 'class')} · {plural(studentTotal, 'student')}{noTeacher > 0 && <> · <b>{noTeacher} without a teacher</b></>}</>
              : 'Each teacher sees only the classes you give them.'}
          </p>
        </div>
        <div className="sys-pagehead__actions">
          <button type="button" className="sys-btn sys-btn--primary" onClick={() => setDrawer({})} disabled={!classes}>New class</button>
        </div>
      </div>

      {error && <div className="sys-banner sys-banner--error" role="alert">{error} <button type="button" className="sys-linkbtn" onClick={load}>Try again</button></div>}
      {classes && classes.length > 0 && teachers.length === 0 && (
        <div className="sys-banner sys-banner--info">Invite your teachers (Teachers page) to give each class a teacher.</div>
      )}

      <section className="sys-panel">
        <div className="sys-toolbar">
          <label className="sys-search">
            <SearchIcon size={14} />
            <input type="search" placeholder="Search class or teacher" aria-label="Search classes" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          {classes && <span className="sys-toolbar__count">{plural(visible.length, 'result')}</span>}
        </div>

        <table className="sys-table ad-classes">
          <thead>
            <tr>
              <th>Class</th>
              <th className="sys-num">Students</th>
              <th>Class teacher</th>
              <th className="sys-table__actions"><span className="sa-visually-hidden">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {!classes && !error && <tr><td colSpan={4} className="sys-table__empty" role="status">Loading classes…</td></tr>}
            {classes && classes.length === 0 && (
              <tr>
                <td colSpan={4} className="sys-table__empty">
                  No classes yet. <button type="button" className="sys-linkbtn" onClick={() => setDrawer({})}>Create the first one</button>, then choose its teacher.
                </td>
              </tr>
            )}
            {classes && classes.length > 0 && visible.length === 0 && (
              <tr><td colSpan={4} className="sys-table__empty">No classes match “{query.trim()}”.</td></tr>
            )}
            {visible.map((c) => (
              <tr
                key={c.classGroupId}
                className="ad-classes__row"
                // The whole row opens the class; its buttons and teacher picker do their own thing.
                onClick={(e) => { if (!e.target.closest('button, select, a, input')) onOpenClass(c.classGroupId); }}
              >
                <td data-label="Class">
                  <button type="button" className="ad-classes__name" onClick={() => onOpenClass(c.classGroupId)}>{classLabel(c)}</button>
                  <div className="sys-table__sub">
                    Academic year {c.academicYear}
                    <span className="ad-classes__count-m"> · {plural(c.studentCount ?? 0, 'student')}</span>
                  </div>
                </td>
                <td data-label="Students" className="sys-num">{c.studentCount ?? 0}</td>
                <td data-label="Class teacher">
                  <select
                    className={`sys-select ad-classes__teacher${c.teacherUserId ? '' : ' is-empty'}`}
                    value={c.teacherUserId ?? ''}
                    onChange={(e) => assign(c, e.target.value)}
                    disabled={savingId === c.classGroupId}
                    aria-label={`Teacher for ${classLabel(c)}`}
                  >
                    <option value="">{c.teacherName && !c.teacherUserId ? `${c.teacherName} (no account)` : 'No teacher'}</option>
                    {teachers.map((t) => <option key={t.userId} value={t.userId}>{t.fullName}</option>)}
                  </select>
                </td>
                <td className="sys-table__actions">
                  <button type="button" className="sys-btn sys-btn--secondary sys-btn--sm" onClick={() => setAdding({ cls: c, step: 'choose' })} aria-label={`Add students to ${classLabel(c)}`}>
                    Add students
                  </button>
                  <button type="button" className="sys-btn sys-btn--secondary sys-btn--sm" onClick={() => setDrawer(c)} aria-label={`Edit ${classLabel(c)}`}>Edit</button>
                  <button type="button" className="ad-classes__open" onClick={() => onOpenClass(c.classGroupId)} aria-label={`Open ${classLabel(c)}`}>
                    <ArrowRightIcon size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {adding && (
        <AddStudents
          cls={adding.cls}
          classes={classes ?? []}
          step={adding.step}
          onStep={(step) => setAdding({ cls: adding.cls, step })}
          onClose={() => setAdding(null)}
          onDone={load}
          onPrintCards={onPrintCards}
        />
      )}

      {drawer && (
        <ClassDialog
          key={drawer.classGroupId ?? 'new'}
          cls={drawer.classGroupId ? drawer : null}
          classes={classes ?? []}
          schoolId={schoolId}
          teachers={teachers}
          onClose={() => setDrawer(null)}
          onDone={async (message) => {
            setDrawer(null);
            showToast(message);
            await load();
          }}
        />
      )}
    </div>
  );
}

/**
 * Dialog box to create a class or fix one set up by mistake: form, stream,
 * year and teacher. Saving an edit asks "are you sure?" with the list of
 * changes; Delete opens its own "are you sure?" (see DeleteClassDialog).
 */
function ClassDialog({ cls, classes, schoolId, teachers, onClose, onDone }) {
  const isNew = !cls;
  const thisYear = new Date().getFullYear();
  const [form, setForm] = useState(() => ({
    grade: cls?.grade ?? 'Form 1',
    stream: cls?.stream ?? '',
    year: String(cls?.academicYear ?? thisYear),
    teacherUserId: cls?.teacherUserId ?? '',
  }));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'save' | 'delete'

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const teacherName = (id) => teachers.find((t) => t.userId === id)?.fullName ?? (id ? 'Unknown teacher' : 'No teacher');
  const preview = [form.grade, form.stream.trim()].filter(Boolean).join(' ') || 'Class';
  // The lists, keeping a value saved earlier that isn't one of the usual ones.
  const grades = cls?.grade && !GRADES.includes(cls.grade) ? [cls.grade, ...GRADES] : GRADES;
  const years = [...new Set([thisYear - 1, thisYear, thisYear + 1, cls?.academicYear].filter(Boolean))].sort();

  // What an edit changes, for the patch and for the "are you sure?" list.
  const changes = useMemo(() => {
    if (isNew) return [];
    const list = [];
    if (form.grade !== cls.grade) list.push({ key: 'grade', label: 'Form', from: cls.grade, to: form.grade, value: form.grade });
    if (form.stream.trim() !== (cls.stream ?? '')) {
      list.push({ key: 'stream', label: 'Stream', from: cls.stream || 'None', to: form.stream.trim() || 'None', value: form.stream.trim() });
    }
    if (Number(form.year) !== cls.academicYear) {
      list.push({ key: 'academicYear', label: 'Year', from: String(cls.academicYear), to: form.year, value: Number(form.year) });
    }
    if ((form.teacherUserId || null) !== (cls.teacherUserId ?? null)) {
      list.push({ key: 'teacherUserId', label: 'Teacher', from: cls.teacherName ?? 'No teacher', to: teacherName(form.teacherUserId), value: form.teacherUserId || null });
    }
    return list;
  }, [isNew, cls, form]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit() {
    setError(null);
    if (!isNew) {
      if (changes.length > 0) setConfirm('save');
      return;
    }
    setBusy(true);
    try {
      const created = await createClass(schoolId, {
        grade: form.grade, stream: form.stream.trim(), teacherUserId: form.teacherUserId, academicYear: Number(form.year),
      });
      await onDone(`${classLabel(created)} created`);
    } catch (err) {
      setError(err.message ?? 'Could not create the class');
      setBusy(false);
    }
  }

  async function saveConfirmed() {
    setBusy(true);
    setError(null);
    try {
      const updated = await updateClass(cls.classGroupId, Object.fromEntries(changes.map((c) => [c.key, c.value])));
      await onDone(`${classLabel(updated)} saved`);
    } catch (err) {
      setConfirm(null);
      setError(err.message ?? 'Could not save the class');
      setBusy(false);
    }
  }

  return (
    <>
      <Drawer
        title={isNew ? 'New class' : `Edit ${classLabel(cls)}`}
        subtitle={isNew ? 'Teachers see only the classes you give them.' : `${plural(cls.studentCount ?? 0, 'student')} · ${cls.teacherName ?? 'no teacher yet'}`}
        onClose={onClose}
        busy={busy}
        footerStart={!isNew && (
          <button type="button" className="sys-btn sys-btn--danger-text" onClick={() => setConfirm('delete')} disabled={busy}>
            Delete class
          </button>
        )}
        footer={(
          <>
            <button type="button" className="sys-btn sys-btn--secondary" onClick={onClose} disabled={busy}>Cancel</button>
            <button type="submit" form="class-form" className="sys-btn sys-btn--primary" disabled={busy || (!isNew && changes.length === 0)}>
              {busy && !confirm ? 'Saving…' : isNew ? 'Create class' : 'Save changes'}
            </button>
          </>
        )}
      >
        {error && <div className="sys-banner sys-banner--error" role="alert">{error}</div>}

        <form id="class-form" className="ad-classform" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
          <div className="ad-classform__name">
            <div className="sys-field">
              <label className="sys-field__label" htmlFor="cl-grade">Form</label>
              <select id="cl-grade" className="sys-input" value={form.grade} onChange={set('grade')} disabled={busy}>
                {grades.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="sys-field">
              <label className="sys-field__label" htmlFor="cl-stream">Stream <span className="sys-muted">(optional)</span></label>
              <input id="cl-stream" className="sys-input" placeholder="e.g. East" value={form.stream} maxLength={40}
                onChange={set('stream')} disabled={busy} autoComplete="off" autoFocus />
            </div>
            <div className="ad-classform__preview" aria-live="polite">
              <span>Shows as</span>
              <b>{preview}</b>
            </div>
          </div>

          <div className="ad-classform__row">
            <div className="sys-field">
              <label className="sys-field__label" htmlFor="cl-year">Academic year</label>
              <select id="cl-year" className="sys-input" value={form.year} onChange={set('year')} disabled={busy}>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="sys-field">
              <label className="sys-field__label" htmlFor="cl-teacher">Class teacher</label>
              <select id="cl-teacher" className="sys-input" value={form.teacherUserId} onChange={set('teacherUserId')} disabled={busy}>
                <option value="">{isNew ? 'Choose later' : 'No teacher'}</option>
                {teachers.map((t) => <option key={t.userId} value={t.userId}>{t.fullName}</option>)}
              </select>
            </div>
          </div>
        </form>
      </Drawer>

      {confirm === 'save' && (
        <ConfirmDialog
          tone="primary"
          Icon={CheckCircleIcon}
          title={`Save changes to ${classLabel(cls)}?`}
          body="Its students and their attendance stay with the class."
          confirmLabel="Yes, save changes"
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={saveConfirmed}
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

      {confirm === 'delete' && (
        <DeleteClassDialog cls={cls} classes={classes} onCancel={() => setConfirm(null)} onDeleted={onDone} />
      )}
    </>
  );
}

/**
 * "Are you sure?" before deleting a class. A class with students asks what
 * happens to them: move them (with their attendance) to another class, or
 * delete them too, which needs the class name typed in.
 */
function DeleteClassDialog({ cls, classes, onCancel, onDeleted }) {
  const count = cls.studentCount ?? 0;
  const others = classes.filter((c) => c.classGroupId !== cls.classGroupId);
  const [mode, setMode] = useState(others.length > 0 ? 'move' : 'delete');
  const [moveTo, setMoveTo] = useState(others[0]?.classGroupId ?? '');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const name = classLabel(cls);
  const target = others.find((c) => c.classGroupId === moveTo);

  const ready = count === 0 || (mode === 'move' ? Boolean(target) : typed.trim().toLowerCase() === name.toLowerCase());

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      if (count === 0) {
        await deleteClass(cls.classGroupId);
        await onDeleted(`${name} deleted`);
      } else if (mode === 'move') {
        await deleteClass(cls.classGroupId, { students: 'move', moveTo });
        await onDeleted(`${name} deleted. ${plural(count, 'student')} moved to ${classLabel(target)}`);
      } else {
        await deleteClass(cls.classGroupId, { students: 'delete' });
        await onDeleted(`${name} and its ${plural(count, 'student')} deleted`);
      }
    } catch (err) {
      setError(err.message ?? 'Could not delete the class');
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      tone="danger"
      title={`Delete ${name}?`}
      body={count === 0
        ? 'It has no students, so nothing else is lost. This cannot be undone.'
        : `It has ${plural(count, 'student')}. Choose what happens to them.`}
      confirmLabel={count === 0 ? 'Yes, delete class' : mode === 'move' ? 'Move students and delete' : 'Delete class and students'}
      busy={busy}
      error={error}
      confirmDisabled={!ready}
      onCancel={onCancel}
      onConfirm={confirm}
    >
      {count > 0 && (
        <fieldset className="ad-choice" disabled={busy}>
          <legend className="sa-visually-hidden">What happens to the students</legend>
          <div className={`ad-choice__opt${mode === 'move' ? ' is-on' : ''}${others.length === 0 ? ' is-off' : ''}`}>
            <label className="ad-choice__head">
              <input type="radio" name="del-mode" value="move" checked={mode === 'move'} onChange={() => setMode('move')} disabled={others.length === 0} />
              <span>
                <b>Move them to another class</b>
                <small>{others.length === 0 ? 'There is no other class to move them to.' : 'Their attendance and history move with them.'}</small>
              </span>
            </label>
            {mode === 'move' && others.length > 0 && (
              <select className="sys-input ad-choice__extra" value={moveTo} onChange={(e) => setMoveTo(e.target.value)} aria-label="Move the students to">
                {others.map((c) => <option key={c.classGroupId} value={c.classGroupId}>{classLabel(c)}</option>)}
              </select>
            )}
          </div>
          <div className={`ad-choice__opt ad-choice__opt--danger${mode === 'delete' ? ' is-on' : ''}`}>
            <label className="ad-choice__head">
              <input type="radio" name="del-mode" value="delete" checked={mode === 'delete'} onChange={() => setMode('delete')} />
              <span>
                <b>Delete the students too</b>
                <small>Their attendance, cards and follow-ups are deleted for good.</small>
              </span>
            </label>
            {mode === 'delete' && (
              <div className="ad-choice__extra">
                <label className="ad-choice__type-label" htmlFor="del-type">Type <b>{name}</b> to confirm</label>
                <input id="del-type" className="sys-input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
              </div>
            )}
          </div>
        </fieldset>
      )}
    </ConfirmDialog>
  );
}
