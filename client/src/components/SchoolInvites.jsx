import { useState } from 'react';
import { createSchoolInvite, emailSchoolInvite, revokeSchoolInvite } from '../services/systemAdminService';
import { schoolInviteMessage, shareLinks, joinLink, internationalPhone } from '../lib/inviteMessage';
import { showToast } from '../lib/toast';
import ConfirmDialog from './ConfirmDialog';
import { MailIcon, CheckCircleIcon, XCircleIcon } from './icons';

/**
 * The system admin's invite codes for new schools. Whoever sets up a school
 * with one skips the review queue: the school is approved at once, and its
 * admin can invite teachers straight away.
 */

const STATE_LABEL = { ok: 'Waiting', used: 'Used', revoked: 'Cancelled', expired: 'Expired' };
const STATE_TONE = { ok: 'pending', used: 'active', revoked: 'inactive', expired: 'inactive' };

const formatDate = (value) => {
  if (!value) return null;
  // SQLite datetime('now') is UTC without a zone marker; expiresAt is ISO.
  const d = new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** The list of invites under the school table. */
export function SchoolInviteList({ invites, onRevoked, onUnauthorized }) {
  const [revoking, setRevoking] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function revoke() {
    setBusy(true);
    setError(null);
    try {
      await revokeSchoolInvite(revoking.id);
      showToast('Invite code cancelled');
      setRevoking(null);
      await onRevoked();
    } catch (err) {
      if (onUnauthorized(err)) return;
      setError(err.message ?? 'Could not cancel the invite');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="sys-panel sys-invites" aria-labelledby="sys-invites-title">
      <div className="sys-toolbar">
        <h2 id="sys-invites-title" className="sys-invites__title">School invite codes</h2>
        <span className="sys-toolbar__count">Schools set up with a code are approved at once</span>
      </div>
      <table className="sys-table">
        <thead>
          <tr>
            <th>For</th>
            <th>Created</th>
            <th>Expires</th>
            <th>Status</th>
            <th className="sys-table__actions"><span className="sa-visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {invites.length === 0 && (
            <tr><td colSpan={5} className="sys-table__empty">No invite codes yet. Use “Invite a school” to create one.</td></tr>
          )}
          {invites.map((inv) => (
            <tr key={inv.id}>
              <td data-label="For">
                {inv.registeredSchoolName ?? inv.schoolName ?? <span className="sys-muted">Any school</span>}
                {(inv.email || inv.note) && <div className="sys-table__sub">{[inv.email, inv.note].filter(Boolean).join(' · ')}</div>}
              </td>
              <td data-label="Created" className="sys-nowrap">
                {formatDate(inv.createdAt) ?? '-'}
                {inv.createdBy && <div className="sys-table__sub">by {inv.createdBy}</div>}
              </td>
              <td data-label="Expires" className="sys-nowrap">{inv.state === 'used' ? '-' : formatDate(inv.expiresAt) ?? '-'}</td>
              <td data-label="Status">
                <span className={`sys-status sys-status--${STATE_TONE[inv.state]}`}>{STATE_LABEL[inv.state] ?? inv.state}</span>
                {inv.state === 'used' && inv.usedAt && <div className="sys-table__sub">{formatDate(inv.usedAt)}</div>}
              </td>
              <td className="sys-table__actions">
                {inv.state === 'ok' && (
                  <button type="button" className="sys-btn sys-btn--sm sys-btn--secondary" onClick={() => setRevoking(inv)}>Cancel code</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {revoking && (
        <ConfirmDialog
          tone="danger"
          Icon={XCircleIcon}
          title="Cancel this invite code?"
          body="Nobody will be able to set up a school with it. You can create a new one at any time."
          confirmLabel="Yes, cancel it"
          cancelLabel="Keep it"
          busy={busy}
          error={error}
          onCancel={() => { setRevoking(null); setError(null); }}
          onConfirm={revoke}
        />
      )}
    </section>
  );
}

/** "Invite a school": optional details, then the new code with ways to send it. */
export function InviteSchoolDialog({ onClose, onCreated, onUnauthorized }) {
  const [schoolName, setSchoolName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [issued, setIssued] = useState(null);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const invite = await createSchoolInvite({ schoolName, email, note });
      setIssued(invite);
      await onCreated();
    } catch (err) {
      if (onUnauthorized(err)) return;
      setError(err.message ?? 'Could not create the invite');
    } finally {
      setBusy(false);
    }
  }

  if (issued) return <IssuedInviteDialog invite={issued} onClose={onClose} onUnauthorized={onUnauthorized} />;

  return (
    <ConfirmDialog
      tone="primary"
      Icon={MailIcon}
      title="Invite a school"
      body="You get a one-time code to send. Whoever sets up a school with it skips the review queue: the school is approved at once."
      confirmLabel="Create invite code"
      busy={busy}
      error={error}
      onCancel={onClose}
      onConfirm={create}
    >
      <div className="sa-field">
        <label className="sa-field__label" htmlFor="si-school">School name <span className="field__opt">(optional, filled in for them)</span></label>
        <input id="si-school" className="sa-field__input" value={schoolName} onChange={(e) => setSchoolName(e.target.value)}
          placeholder="e.g. Benson Secondary School" maxLength={120} disabled={busy} autoFocus />
      </div>
      <div className="sa-field">
        <label className="sa-field__label" htmlFor="si-email">Their email <span className="field__opt">(optional, only this email can use the code)</span></label>
        <input id="si-email" className="sa-field__input" type="email" inputMode="email" value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="principal@school.ac.ke" maxLength={254} disabled={busy} />
      </div>
      <div className="sa-field">
        <label className="sa-field__label" htmlFor="si-note">Note for yourself <span className="field__opt">(optional)</span></label>
        <input id="si-note" className="sa-field__input" value={note} onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Met at the county heads' meeting" maxLength={200} disabled={busy} />
      </div>
    </ConfirmDialog>
  );
}

const CHANNELS = [
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'sms', label: 'SMS' },
  { key: 'email', label: 'Email' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** 0712 345 678, +254 712 345 678 and the like: 10 to 15 digits once written as 254... */
const isPhone = (value) => /^\d{10,15}$/.test(internationalPhone(value));

/**
 * The new code, shown once. WhatsApp, SMS and Email each open a box below
 * them asking where to send it. Email goes out from SmartAttend straight
 * away; WhatsApp and SMS open the app on this device with the number and
 * message filled in, ready to send (SmartAttend has no SMS or WhatsApp
 * account of its own).
 */
function IssuedInviteDialog({ invite, onClose, onUnauthorized }) {
  const [channel, setChannel] = useState(null);
  const [email, setEmail] = useState(invite.email ?? '');
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [sentTo, setSentTo] = useState(null);

  const message = schoolInviteMessage(invite);
  const links = shareLinks({ phone, email, subject: 'Set up your school on SmartAttend', message });
  const emailOk = EMAIL_RE.test(email.trim());
  const phoneOk = isPhone(phone);
  const appName = channel === 'whatsapp' ? 'WhatsApp' : 'your messages app';
  const openLabel = channel === 'whatsapp' ? 'Open WhatsApp' : 'Open SMS';

  function pick(key) {
    setChannel((current) => (current === key ? null : key));
    setSendError(null);
  }

  async function sendEmail() {
    if (!emailOk || sending) return;
    setSending(true);
    setSendError(null);
    try {
      const { to } = await emailSchoolInvite(invite.id, { code: invite.code, email });
      setSentTo(to);
      showToast(`Invite sent to ${to}`);
    } catch (err) {
      if (onUnauthorized?.(err)) return;
      setSendError(err.message ?? 'Could not send the email');
    } finally {
      setSending(false);
    }
  }

  function openApp() {
    if (!phoneOk) return;
    window.open(links[channel], channel === 'whatsapp' ? '_blank' : '_self', 'noreferrer');
  }

  // The dialog is a form whose submit means "Done", so Enter in a box here sends instead.
  const onEnter = (action) => (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    action();
  };

  async function copy(text, what) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${what} copied`);
    } catch {
      showToast('Could not copy. Select the text and copy it instead.', { tone: 'error' });
    }
  }

  return (
    <ConfirmDialog
      tone="primary"
      Icon={CheckCircleIcon}
      title="Invite code ready"
      body="Send it now. This is the only time the code is shown. It works once, for 7 days."
      confirmLabel="Done"
      hideCancel
      onCancel={onClose}
      onConfirm={onClose}
    >
      <p className="sys-invite-code" aria-label="Invite code">{invite.code}</p>
      <div className="sys-share" role="group" aria-label="Send the code by">
        {CHANNELS.map((c) => (
          <button
            key={c.key}
            type="button"
            className="sys-share__btn"
            aria-pressed={channel === c.key}
            aria-expanded={channel === c.key}
            aria-controls="sys-share-panel"
            onClick={() => pick(c.key)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {channel === 'email' && (
        <div className="sys-share__panel" id="sys-share-panel">
          <label className="sa-field__label" htmlFor="sys-share-email">Send to</label>
          <div className="sys-share__row">
            <input
              id="sys-share-email"
              className="sa-field__input"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="principal@school.ac.ke"
              value={email}
              readOnly={Boolean(invite.email)}
              onChange={(e) => { setEmail(e.target.value); setSentTo(null); }}
              onKeyDown={onEnter(sendEmail)}
              maxLength={254}
              autoFocus
            />
            <button type="button" className="sys-share__send" onClick={sendEmail} disabled={!emailOk || sending}>
              {sending ? 'Sending…' : sentTo ? 'Send again' : 'Send email'}
            </button>
          </div>
          {invite.email && <p className="sys-share__hint">This code only works for this email.</p>}
          {sentTo && !sendError && <p className="sys-share__hint sys-share__hint--ok" role="status">Sent to {sentTo}.</p>}
          {sendError && <p className="sys-share__hint sys-share__hint--error" role="alert">{sendError}</p>}
        </div>
      )}

      {(channel === 'whatsapp' || channel === 'sms') && (
        <div className="sys-share__panel" id="sys-share-panel">
          <label className="sa-field__label" htmlFor="sys-share-phone">Their phone number</label>
          <div className="sys-share__row">
            <input
              id="sys-share-phone"
              className="sa-field__input"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0712 345 678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onKeyDown={onEnter(openApp)}
              maxLength={20}
              autoFocus
            />
            {phoneOk ? (
              <a
                className="sys-share__send"
                href={links[channel]}
                {...(channel === 'whatsapp' ? { target: '_blank', rel: 'noreferrer' } : {})}
              >
                {openLabel}
              </a>
            ) : (
              <button type="button" className="sys-share__send" disabled>{openLabel}</button>
            )}
          </div>
          <p className="sys-share__hint">Opens {appName} with the number and message filled in. Press send there.</p>
        </div>
      )}

      <div className="sys-share sys-share--copy">
        <button type="button" className="sys-btn sys-btn--secondary" onClick={() => copy(joinLink(invite.code), 'Link')}>Copy link</button>
        <button type="button" className="sys-btn sys-btn--secondary" onClick={() => copy(invite.code, 'Code')}>Copy code</button>
      </div>
    </ConfirmDialog>
  );
}
