import { db } from '../db/database';
import { syncClassAttendance } from './teacherService';

jest.mock('../auth/session', () => ({ authHeaders: async () => ({}) }));

beforeEach(async () => {
  if (db.isOpen()) db.close();
  await db.delete();
  await db.open();
});

afterAll(async () => {
  if (db.isOpen()) db.close();
  await db.delete();
});

const mark = (studentId, eventId, date, extra = {}) => ({
  eventId, studentId, date, status: 'present', captureMethod: 'manual', reason: null,
  createdAt: `${date}T06:00:00Z`, ...extra,
});

describe('syncClassAttendance', () => {
  it('drops sent marks the server no longer has, and keeps the rest', async () => {
    await db.students.bulkAdd([
      { studentId: 'stu-1', classGroupId: 'class-1', fullName: 'Amina' },
      { studentId: 'stu-2', classGroupId: 'class-1', fullName: 'Brian' },
    ]);
    const kept = mark('stu-1', '11111111-1111-4111-8111-111111111111', '2026-11-27');
    const deletedOnServer = mark('stu-1', '22222222-2222-4222-8222-222222222222', '2026-11-30');
    const unsent = mark('stu-2', '33333333-3333-4333-8333-333333333333', '2026-11-30');
    const tooOld = mark('stu-2', '44444444-4444-4444-8444-444444444444', '2026-01-05');
    await db.attendanceEvents.bulkAdd([
      { ...kept, syncedAt: '2026-11-27T06:01:00Z' },
      { ...deletedOnServer, syncedAt: '2026-11-30T06:01:00Z' },
      { ...unsent, syncedAt: null },
      { ...tooOld, syncedAt: '2026-01-05T06:01:00Z' },
    ]);
    await db.syncQueue.add({ eventId: unsent.eventId, status: 'pending', createdAt: unsent.createdAt, attemptCount: 0 });

    const fetchImpl = jest.fn().mockResolvedValue({
      ok: true, status: 200, json: async () => ({ classGroupId: 'class-1', since: '2026-08-01', records: [kept] }),
    });
    await syncClassAttendance('class-1', { fetchImpl });

    const left = (await db.attendanceEvents.toArray()).map((e) => e.eventId).sort();
    // The deleted mark goes; the unsent one and one older than the window stay.
    expect(left).toEqual([kept.eventId, unsent.eventId, tooOld.eventId].sort());
  });
});
