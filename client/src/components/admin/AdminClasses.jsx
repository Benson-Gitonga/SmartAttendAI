import { useCallback, useEffect, useState } from 'react';
import { useLiveRefresh } from '../../lib/liveUpdates';
import { useAuth } from '../../auth/AuthContext';
import { getSchoolClasses, getTeachers, createClass, updateClass, deleteClass } from '../../services/adminService';
import { showToast } from '../../lib/toast';
import ConfirmDialog from '../ConfirmDialog';
import { ArrowRightIcon, BuildingIcon, UserIcon } from '../icons';

const GRADES = ['Form 1', 'Form 2', 'Form 3', 'Form 4', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'];
const classLabel = (c) => [c.grade, c.stream].filter(Boolean).join(' ') || 'Class';

/** Every class in the school: create classes and choose who teaches each one. */
export default function AdminClasses({ onOpenClass }) {
  const { user } = useAuth();
  const schoolId = user?.schoolId;
  const [classes, setClasses] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null); // the class being fixed
  const [deleting, setDeleting] = useState(null); // the class about to be deleted
  const [savingId, setSavingId] = useState(null);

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

  return (
    <div className="ad-page">
      <div className="page-head">
        <div>
          <h2 className="page-head__title">Classes</h2>
          <p className="page-head__sub">
            You set up the school&apos;s classes. Each teacher sees only the classes you give them.
          </p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="btn btn--sm" onClick={() => setCreating(true)}>+ New class</button>
        </div>
      </div>

      {error && <div className="notice notice--err" role="alert">{error}</div>}
      {!error && classes === null && <p className="empty">Loading classes…</p>}

      {classes && classes.length === 0 && (
        <div className="ad-empty">
          <span className="ad-empty__icon"><BuildingIcon size={24} /></span>
          <p className="ad-empty__title">No classes yet</p>
          <p className="ad-empty__text">Create your first class, then choose its teacher.</p>
          <button type="button" className="btn btn--sm" onClick={() => setCreating(true)}>+ New class</button>
        </div>
      )}

      {classes && classes.length > 0 && (
        <div className="ad-list" role="list">
          {classes.map((c) => (
            <div key={c.classGroupId} className="ad-row" role="listitem">
              <button type="button" className="ad-row__main" onClick={() => onOpenClass(c.classGroupId)}>
                <span className="ad-row__name">{classLabel(c)}</span>
                <span className="ad-row__meta">{c.studentCount} student{c.studentCount === 1 ? '' : 's'} · {c.academicYear}</span>
              </button>
              <label className="ad-row__teacher">
                <span className="sr-only">Teacher for {classLabel(c)}</span>
                <UserIcon size={15} />
                <select
                  value={c.teacherUserId ?? ''}
                  onChange={(e) => assign(c, e.target.value)}
                  disabled={savingId === c.classGroupId}
                  aria-label={`Teacher for ${classLabel(c)}`}
                >
                  <option value="">{c.teacherName && !c.teacherUserId ? `${c.teacherName} (no account)` : 'No teacher'}</option>
                  {teachers.map((t) => <option key={t.userId} value={t.userId}>{t.fullName}</option>)}
                </select>
              </label>
              <button type="button" className="sys-btn sys-btn--secondary sys-btn--sm" onClick={() => setEditing(c)} aria-label={`Edit ${classLabel(c)}`}>
                Edit
              </button>
              <button type="button" className="ad-row__go" onClick={() => onOpenClass(c.classGroupId)} aria-label={`Open ${classLabel(c)}`}>
                <ArrowRightIcon size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {classes && teachers.length === 0 && classes.length > 0 && (
        <p className="ad-hint">There are no teacher accounts yet, so classes cannot be assigned. Teacher invites are coming next.</p>
      )}

      {editing && (
        <ClassDialog
          cls={editing}
          schoolId={schoolId}
          teachers={teachers}
          onClose={() => setEditing(null)}
          onDelete={() => { setDeleting(editing); setEditing(null); }}
          onSaved={async (cls) => {
            setEditing(null);
            showToast(`${classLabel(cls)} saved`);
            await load();
          }}
        />
      )}

      {deleting && (
        <DeleteClassDialog
          cls={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={async () => {
            showToast(`${classLabel(deleting)} deleted`);
            setDeleting(null);
            await load();
          }}
        />
      )}

      {creating && (
        <ClassDialog
          schoolId={schoolId}
          teachers={teachers}
          onClose={() => setCreating(false)}
          onSaved={async (cls) => {
            setCreating(false);
            showToast(`${classLabel(cls)} created`);
            await load();
          }}
        />
      )}
    </div>
  );
}

/**
 * Create a class, or fix one set up by mistake (wrong form, stream, year or
 * teacher). With `cls` it edits that class; without, it makes a new one.
 */
function ClassDialog({ cls = null, schoolId, teachers, onClose, onSaved, onDelete }) {
  const editing = Boolean(cls);
  const [grade, setGrade] = useState(cls?.grade ?? 'Form 1');
  const [stream, setStream] = useState(cls?.stream ?? '');
  const [year, setYear] = useState(String(cls?.academicYear ?? new Date().getFullYear()));
  const [teacherUserId, setTeacherUserId] = useState(cls?.teacherUserId ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const yearNum = Number(year);
  const yearOk = Number.isInteger(yearNum) && yearNum >= 2000 && yearNum <= 2100;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      if (!editing) {
        await onSaved(await createClass(schoolId, { grade: grade.trim(), stream: stream.trim(), teacherUserId, academicYear: yearNum }));
        return;
      }
      // Send only what changed, so an untouched teacher isn't re-saved.
      const patch = {};
      if (grade.trim() !== cls.grade) patch.grade = grade.trim();
      if (stream.trim() !== (cls.stream ?? '')) patch.stream = stream.trim();
      if (yearNum !== cls.academicYear) patch.academicYear = yearNum;
      if ((teacherUserId || null) !== (cls.teacherUserId ?? null)) patch.teacherUserId = teacherUserId || null;
      if (Object.keys(patch).length === 0) {
        onClose();
        return;
      }
      await onSaved(await updateClass(cls.classGroupId, patch));
    } catch (err) {
      setError(err.message ?? (editing ? 'Could not save the class' : 'Could not create the class'));
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      tone="primary"
      Icon={BuildingIcon}
      title={editing ? `Edit ${classLabel(cls)}` : 'New class'}
      body={editing
        ? 'Fix the form, stream, year or teacher. Its students and their attendance stay with the class.'
        : 'The teacher you choose will see this class on their phone the next time they open SmartAttend.'}
      confirmLabel={editing ? 'Save changes' : 'Create class'}
      busy={busy}
      error={error}
      confirmDisabled={!grade.trim() || !yearOk}
      onCancel={onClose}
      onConfirm={save}
    >
      <div className="sa-field ad-dialog-row">
        <label className="sa-field__label" htmlFor="nc-grade">Form / grade</label>
        <input id="nc-grade" className="sa-field__input sa-field__input--line" list="nc-grades" value={grade}
          maxLength={40} onChange={(e) => setGrade(e.target.value)} disabled={busy} autoFocus />
        <datalist id="nc-grades">{GRADES.map((g) => <option key={g} value={g} />)}</datalist>
      </div>
      <div className="sa-field ad-dialog-row">
        <label className="sa-field__label" htmlFor="nc-stream">Stream <span className="field__opt">(optional)</span></label>
        <input id="nc-stream" className="sa-field__input sa-field__input--line" placeholder="e.g. North, A, Blue" value={stream}
          maxLength={40} onChange={(e) => setStream(e.target.value)} disabled={busy} />
      </div>
      <div className="sa-field ad-dialog-row">
        <label className="sa-field__label" htmlFor="nc-year">Academic year</label>
        <input id="nc-year" className="sa-field__input sa-field__input--line" type="number" inputMode="numeric"
          min={2000} max={2100} value={year} onChange={(e) => setYear(e.target.value)} disabled={busy} />
      </div>
      <div className="sa-field ad-dialog-row">
        <label className="sa-field__label" htmlFor="nc-teacher">Class teacher</label>
        <select id="nc-teacher" className="sa-field__input sa-field__input--line" value={teacherUserId}
          onChange={(e) => setTeacherUserId(e.target.value)} disabled={busy}>
          <option value="">{editing ? 'No teacher' : 'Choose later'}</option>
          {teachers.map((t) => <option key={t.userId} value={t.userId}>{t.fullName}</option>)}
        </select>
      </div>
      {editing && (
        <p className="ad-dialog-note">
          {cls.studentCount > 0
            ? `To delete this class, first move its ${cls.studentCount} student${cls.studentCount === 1 ? '' : 's'} to another class on the Students page.`
            : (
              <>
                Made this class by mistake?{' '}
                <button type="button" className="sys-linkbtn ad-dialog-note__danger" onClick={onDelete} disabled={busy}>
                  Delete this class
                </button>
              </>
            )}
        </p>
      )}
    </ConfirmDialog>
  );
}

/** "Are you sure?" before deleting an empty class. The server refuses one with students. */
function DeleteClassDialog({ cls, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await deleteClass(cls.classGroupId);
      await onDeleted();
    } catch (err) {
      setError(err.message ?? 'Could not delete the class');
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      tone="danger"
      title={`Are you sure you want to delete ${classLabel(cls)}?`}
      body="The class is removed from the school. This cannot be undone."
      confirmLabel="Yes, delete"
      busy={busy}
      error={error}
      onCancel={onClose}
      onConfirm={confirm}
    />
  );
}
