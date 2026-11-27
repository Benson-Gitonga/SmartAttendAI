import { db } from '../db/database';
import {
  signIn, signOut, refreshSession, registerSchool, loadStoredSession, authHeaders, isSessionValid, SESSION_KEY,
} from './session';

const reply = (status, body = {}) => jest.fn().mockResolvedValue({
  ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body),
});

const SERVER_REPLY = {
  token: 'signed.token',
  expiresAt: Date.now() + 30 * 86_400_000,
  user: { userId: 'user-1', email: 'g.achieng@kisumuday.ac.ke', fullName: 'Grace Achieng', role: 'admin', schoolId: 'school-1', jobTitle: 'Principal' },
  school: { schoolId: 'school-1', name: 'Kisumu Day Secondary School', status: 'pending' },
};

beforeEach(async () => {
  await db.authState.clear();
  sessionStorage.clear();
});

describe('signIn', () => {
  it('keeps the server token, and stays signed in for as long as it lasts', async () => {
    const fetchImpl = reply(200, SERVER_REPLY);
    const session = await signIn(' g.achieng@kisumuday.ac.ke ', 'pw', { fetchImpl });

    expect(fetchImpl).toHaveBeenCalledWith('/api/auth/login', expect.objectContaining({ method: 'POST' }));
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toEqual({ email: 'g.achieng@kisumuday.ac.ke', password: 'pw' });
    expect(session).toMatchObject({
      mode: 'server', username: 'g.achieng@kisumuday.ac.ke', displayName: 'Grace Achieng', role: 'admin',
      schoolId: 'school-1', schoolStatus: 'pending', token: 'signed.token', tokenExpiresAt: SERVER_REPLY.expiresAt,
    });
    expect(isSessionValid(session)).toBe(true);
    expect(isSessionValid(session, SERVER_REPLY.expiresAt + 1)).toBe(false);
    expect(await loadStoredSession()).toMatchObject({ token: 'signed.token' });
  });

  it.each([
    [401, {}, 'WRONG', /Wrong email or password/],
    [403, { reason: 'disabled', error: 'This account has been disabled.' }, 'DISABLED', /disabled/],
    [429, { retryAfterSeconds: 120 }, 'LOCKED', /2 minutes/],
    [500, {}, 'FAILED', /500/],
  ])('explains a %i', async (status, body, code, message) => {
    const err = await signIn('a@b.ke', 'pw', { fetchImpl: reply(status, body) }).catch((e) => e);
    expect(err.code).toBe(code);
    expect(err.message).toMatch(message);
    expect(await loadStoredSession()).toBeNull();
  });

  it('explains a server that cannot be reached', async () => {
    const err = await signIn('a@b.ke', 'pw', { fetchImpl: jest.fn().mockRejectedValue(new TypeError('x')) }).catch((e) => e);
    expect(err.code).toBe('NETWORK');
  });
});

describe('registerSchool', () => {
  it('sends the application and signs nobody in: the applicant confirms their email next', async () => {
    const fetchImpl = reply(201, { school: { schoolId: 'school-1', status: 'pending' }, email: 'g.achieng@kisumuday.ac.ke', emailSent: true });
    const result = await registerSchool({ school: { name: 'x', county: 'Kisumu' }, applicant: {} }, { fetchImpl });
    expect(fetchImpl.mock.calls[0][0]).toBe('/api/schools/register');
    expect(result.email).toBe('g.achieng@kisumuday.ac.ke');
    expect(await loadStoredSession()).toBeNull();
  });

  it('passes on which field clashed', async () => {
    const err = await registerSchool({}, { fetchImpl: reply(409, { error: 'taken', field: 'school_code' }) }).catch((e) => e);
    expect(err).toMatchObject({ code: 'CONFLICT', field: 'school_code', message: 'taken' });
  });
});

describe('stored sessions', () => {
  it('drops a session that the server never issued', async () => {
    await db.authState.put({ key: SESSION_KEY, mode: 'local', username: 'old@device.ke', role: 'admin', expiresAt: Date.now() + 1e6 });
    expect(await loadStoredSession()).toBeNull();
    expect(await db.authState.get(SESSION_KEY)).toBeUndefined();
  });

  it('signs requests with the stored token, and nothing when signed out', async () => {
    expect(await authHeaders()).toEqual({});
    await signIn('a@b.ke', 'pw', { fetchImpl: reply(200, SERVER_REPLY) });
    expect(await authHeaders()).toEqual({ Authorization: 'Bearer signed.token' });
  });

  it('treats a session saved by an older build, with its one-hour lock, as signed in until the token runs out', async () => {
    const session = await signIn('a@b.ke', 'pw', { fetchImpl: reply(200, SERVER_REPLY) });
    expect(isSessionValid({ ...session, expiresAt: Date.now() - 1 })).toBe(true);
  });
});

describe('refreshSession', () => {
  it('swaps an old token for a new one', async () => {
    await signIn('a@b.ke', 'pw', { fetchImpl: reply(200, SERVER_REPLY) });
    const fetchImpl = reply(200, { ...SERVER_REPLY, token: 'newer.token' });
    const result = await refreshSession({ fetchImpl, now: Date.now() + 13 * 3_600_000 });
    expect(result.status).toBe('renewed');
    expect(fetchImpl.mock.calls[0][1].headers).toEqual({ Authorization: 'Bearer signed.token' });
    expect(await authHeaders()).toEqual({ Authorization: 'Bearer newer.token' });
  });

  it('leaves a recent token alone, and reports one the server refuses', async () => {
    await signIn('a@b.ke', 'pw', { fetchImpl: reply(200, SERVER_REPLY) });
    const fetchImpl = reply(401);
    expect((await refreshSession({ fetchImpl })).status).toBe('skipped');
    expect(fetchImpl).not.toHaveBeenCalled();
    expect((await refreshSession({ fetchImpl, force: true })).status).toBe('signed_out');
  });
});

describe('one sign-in per tab', () => {
  const TEACHER_REPLY = {
    ...SERVER_REPLY,
    token: 'teacher.token',
    user: { ...SERVER_REPLY.user, userId: 'user-2', email: 'otieno@kisumuday.ac.ke', fullName: 'Ms. Otieno', role: 'teacher' },
  };
  // Another tab: its own sessionStorage, the same IndexedDB.
  const inAnotherTab = async (fn) => {
    const mine = { ...sessionStorage };
    sessionStorage.clear();
    try {
      return await fn();
    } finally {
      sessionStorage.clear();
      Object.entries(mine).forEach(([k, v]) => sessionStorage.setItem(k, v));
    }
  };

  it('keeps this tab signed in as the admin when another tab signs in as a teacher', async () => {
    await signIn('g.achieng@kisumuday.ac.ke', 'pw', { fetchImpl: reply(200, SERVER_REPLY) });
    await inAnotherTab(() => signIn('otieno@kisumuday.ac.ke', 'pw', { fetchImpl: reply(200, TEACHER_REPLY) }));

    expect((await loadStoredSession()).username).toBe('g.achieng@kisumuday.ac.ke');
    expect(await authHeaders()).toEqual({ Authorization: 'Bearer signed.token' });
    // A brand-new tab starts from the latest sign-in.
    expect((await inAnotherTab(loadStoredSession)).username).toBe('otieno@kisumuday.ac.ke');
  });

  it('signing out one tab leaves the other signed in', async () => {
    await signIn('g.achieng@kisumuday.ac.ke', 'pw', { fetchImpl: reply(200, SERVER_REPLY) });
    await inAnotherTab(async () => {
      await signIn('otieno@kisumuday.ac.ke', 'pw', { fetchImpl: reply(200, TEACHER_REPLY) });
      await signOut();
      expect(await loadStoredSession()).toBeNull();
    });
    expect((await loadStoredSession()).username).toBe('g.achieng@kisumuday.ac.ke');
  });

  it('a tab that signed out stays signed out when reloaded', async () => {
    await signIn('g.achieng@kisumuday.ac.ke', 'pw', { fetchImpl: reply(200, SERVER_REPLY) });
    await inAnotherTab(() => signIn('otieno@kisumuday.ac.ke', 'pw', { fetchImpl: reply(200, TEACHER_REPLY) }));
    await signOut();
    expect(await loadStoredSession()).toBeNull();
  });
});
