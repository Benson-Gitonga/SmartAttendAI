import { useCallback, useEffect, useState } from 'react';
import { useLiveRefresh } from '../lib/liveUpdates';
import { getSchoolOverview, getSchoolClasses, getSchoolFlagged } from '../services/adminService';
import { useAuth } from '../auth/AuthContext';
import { authHeaders } from '../auth/session';
import Avatar from './Avatar';
import { ArrowRightIcon, PhoneIcon, MailIcon, ChevronDownIcon } from './icons';

const RISK_LABEL = { red: 'High risk', amber: 'Medium risk' };
const METHOD_LABEL = {
  parent_call: 'Called parent/guardian', sms: 'Sent SMS', home_visit: 'Home visit', meeting: 'Met at school', other: 'Other',
};

const fmtDate = (iso) =>
  iso ? new Date(iso.replace(' ', 'T')).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

/** Plain-English line for one detected attendance pattern. */
function describePattern(p) {
  if (p.kind === 'streak') {
    return p.ongoing
      ? `Absent ${p.days} school days in a row, still ongoing (since ${fmtDate(p.from)})`
      : `Absent ${p.days} school days in a row (${fmtDate(p.from)} – ${fmtDate(p.to)})`;
  }
  if (p.kind === 'weekday') return `Missed ${p.missed} of the last ${p.of} ${p.weekday}s`;
  return null;
}

/** School admin home: every class and every flagged student, read live from the server. */
export default function AdminOverview({ onOpenClass }) {
  const { user } = useAuth();
  const schoolId = user?.schoolId;

  const [overview, setOverview] = useState(null);
  const [classes, setClasses] = useState([]);
  const [flagged, setFlagged] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [logging, setLogging] = useState(null);
  const [method, setMethod] = useState('parent_call');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const [expanded, setExpanded] = useState(null);
  const [history, setHistory] = useState({}); // studentId -> follow-ups | 'loading' | 'error'

  async function loadHistory(studentId) {
    setHistory((h) => ({ ...h, [studentId]: 'loading' }));
    try {
      const res = await fetch(`/api/admin/students/${studentId}/follow-ups`, { headers: await authHeaders() });
      if (!res.ok) throw new Error(`server responded ${res.status}`);
      const { followUps } = await res.json();
      setHistory((h) => ({ ...h, [studentId]: followUps }));
    } catch {
      setHistory((h) => ({ ...h, [studentId]: 'error' }));
    }
  }

  function toggleExpanded(studentId) {
    const next = expanded === studentId ? null : studentId;
    setExpanded(next);
    if (next && !Array.isArray(history[next])) loadHistory(next);
  }

  const load = useCallback(async () => {
    if (!schoolId) return;
    setLoading(true);
    setError(null);
    try {
      const [ov, cls, fl] = await Promise.all([
        getSchoolOverview(schoolId),
        getSchoolClasses(schoolId),
        getSchoolFlagged(schoolId),
      ]);
      setOverview(ov);
      setClasses(cls);
      setFlagged(fl);
    } catch (err) {
      setError(err.message ?? 'Could not reach the server');
    } finally {
      setLoading(false);
    }
  }, [schoolId]);

  useEffect(() => { load(); }, [load]);
  // Another tab saved something, or this tab was opened again: show the latest.
  useLiveRefresh(load);

  async function submitFollowUp(studentId, flag) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/students/${studentId}/follow-ups`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
        // The server logs the follow-up against whoever is signed in.
        body: JSON.stringify({ flag, method, note: note.trim() || null }),
      });
      if (!res.ok) throw new Error(`server responded ${res.status}`);
      setLogging(null);
      setNote('');
      if (history[studentId]) loadHistory(studentId);
      await load();
    } catch (err) {
      setError(err.message ?? 'Could not log the follow-up');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="empty">Loading school overview…</p>;
  if (error) {
    return (
      <p className="empty">Could not reach the server ({error}). Check it's running and you're online.</p>
    );
  }
  if (!overview) return null;

  return (
    <>
      <div className="page-head">
        <div>
          <h2 className="page-head__title">At-risk students</h2>
          <p className="page-head__sub">Students across the school whose attendance needs a closer look.</p>
        </div>
      </div>
      <div className="admin-stats">
        <div className="stat-card">
          <div className="stat-card__value">{overview.classCount}</div>
          <div className="stat-card__label">Classes</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__value">{overview.studentCount}</div>
          <div className="stat-card__label">Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__value">
            {overview.attendanceRateToday != null ? `${Math.round(overview.attendanceRateToday * 100)}%` : '-'}
          </div>
          <div className="stat-card__label">Attendance today</div>
        </div>
        <div className="stat-card stat-card--risk">
          <div className="stat-card__value">{overview.flaggedCount}</div>
          <div className="stat-card__label">Flagged</div>
        </div>
        <div className="stat-card stat-card--risk">
          <div className="stat-card__value">{overview.needsFollowUpCount}</div>
          <div className="stat-card__label">Needs follow-up</div>
        </div>
        {overview.absenceReasons && (
          <div className="stat-card" title="Absences in the last 4 weeks with a reason (fees, sick or other). A student's reasons count towards their risk score only when most of their absences have one.">
            <div className="stat-card__value">
              {overview.absenceReasons.share != null ? `${Math.round(overview.absenceReasons.share * 100)}%` : '-'}
            </div>
            <div className="stat-card__label">Absences with a reason (4 weeks)</div>
          </div>
        )}
      </div>

      <h2 className="section-heading">Classes</h2>
      <div className="admin-table">
        {classes.map((c) => (
          <button
            key={c.classGroupId}
            type="button"
            className="admin-table__row"
            onClick={() => onOpenClass(c.classGroupId)}
          >
            <span className="admin-table__name">{[c.grade, c.stream].filter(Boolean).join(' ') || c.classGroupId}</span>
            <span className="admin-table__meta">{c.teacherName || 'No teacher on record'}</span>
            <span className="admin-table__meta">{c.studentCount} student{c.studentCount === 1 ? '' : 's'}</span>
            <ArrowRightIcon size={15} />
          </button>
        ))}
        {classes.length === 0 && <p className="empty">No classes have reached the server yet.</p>}
      </div>

      <h2 className="section-heading">School-wide flagged students</h2>
      {flagged.length === 0 ? (
        <p className="empty">No students are flagged for attendance risk right now.</p>
      ) : (
        <div className="admin-grid">
          {flagged.map((f) => {
            const open = expanded === f.studentId;
            const reasons = (f.patterns ?? []).map(describePattern).filter(Boolean);
            const fu = history[f.studentId];
            return (
            <article key={f.studentId} className={`alert-card alert-card--${f.flag}${open ? ' is-open' : ''}`}>
              <button
                type="button"
                className="alert-card__head alert-card__toggle"
                onClick={() => toggleExpanded(f.studentId)}
                aria-expanded={open}
                aria-controls={`flag-detail-${f.studentId}`}
              >
                <Avatar name={f.fullName} size="md" />
                <div className="alert-card__id">
                  <div className="alert-card__name">{f.fullName}</div>
                  <div className="alert-card__meta">{f.className} · {f.teacherName || 'unassigned'}</div>
                </div>
                <span className={`pill pill--risk-${f.flag === 'red' ? 'red' : 'amber'}`}>{RISK_LABEL[f.flag]}</span>
                <ChevronDownIcon size={16} className="alert-card__chevron" />
              </button>

              {open && (
                <div id={`flag-detail-${f.studentId}`} className="alert-card__detail">
                  <div className="alert-card__detail-label">Why flagged</div>
                  <ul className="alert-card__reasons">
                    <li>Model estimates a {Math.round(f.dropoutProbability * 100)}% absenteeism risk</li>
                    {reasons.map((r) => <li key={r}>{r}</li>)}
                  </ul>

                  <div className="alert-card__detail-label">Follow-up history</div>
                  {fu === 'loading' || fu === undefined ? (
                    <p className="alert-card__muted">Loading…</p>
                  ) : fu === 'error' ? (
                    <p className="alert-card__muted">Could not load follow-ups.</p>
                  ) : fu.length === 0 ? (
                    <p className="alert-card__muted">No follow-ups logged yet.</p>
                  ) : (
                    <ul className="alert-card__history">
                      {fu.map((h) => (
                        <li key={h.id}>
                          <b>{fmtDate(h.created_at)}</b> · {METHOD_LABEL[h.method] ?? h.method}
                          {h.actor && <span className="alert-card__muted"> by {h.actor}</span>}
                          {h.note && <div className="alert-card__note">{h.note}</div>}
                        </li>
                      ))}
                    </ul>
                  )}

                  {onOpenClass && (
                    <button type="button" className="btn btn--sm btn--ghost" onClick={() => onOpenClass(f.classGroupId)}>
                      Open {f.className || 'class'} <ArrowRightIcon size={14} />
                    </button>
                  )}
                </div>
              )}

              {(f.guardianPhone || f.guardianEmail) && (
                <div className="alert-card__contact">
                  {f.guardianPhone && <a href={`tel:${f.guardianPhone}`}><PhoneIcon size={14} /> {f.guardianPhone}</a>}
                  {f.guardianEmail && <a href={`mailto:${f.guardianEmail}`}><MailIcon size={14} /> {f.guardianEmail}</a>}
                </div>
              )}

              <div className="alert-card__foot">
                <span className="alert-card__risk">
                  Absenteeism risk: <b>{Math.round(f.dropoutProbability * 100)}%</b>
                  <span className={`followup-badge followup-badge--${f.needsFollowUp ? 'needed' : 'done'}`}>
                    {f.needsFollowUp ? ' · not yet followed up' : ' · followed up'}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn btn--sm btn--ghost"
                  onClick={() => setLogging(logging === f.studentId ? null : f.studentId)}
                >
                  Log follow-up
                </button>
              </div>

              {logging === f.studentId && (
                <div className="followup-form" style={{ marginTop: 10 }}>
                  <select className="field__input" value={method} onChange={(e) => setMethod(e.target.value)} disabled={busy}>
                    {Object.entries(METHOD_LABEL).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                  <input
                    className="field__input" style={{ marginTop: 8 }} type="text"
                    placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} disabled={busy}
                  />
                  <button
                    type="button" className="btn btn--sm" style={{ marginTop: 8 }}
                    onClick={() => submitFollowUp(f.studentId, f.flag)} disabled={busy}
                  >
                    {busy ? 'Saving…' : 'Save'}
                  </button>
                </div>
              )}
            </article>
            );
          })}
        </div>
      )}
    </>
  );
}
