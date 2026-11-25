import { PresenceService } from './presence.service';
import { createDbMock } from '../../test/db.mock';

const userId = '11111111-1111-4111-8111-111111111111';
const lastSeenAt = new Date('2026-01-01T00:00:00.000Z');

describe('PresenceService', () => {
  it('переводит пользователя в online и сохраняет прежний lastSeenAt', () => {
    const { db } = createDbMock();
    const presence = new PresenceService(db);

    const state = presence.setOnline(userId, lastSeenAt.toISOString());

    expect(state).toEqual({ status: 'online', lastSeenAt: lastSeenAt.toISOString() });
    expect(presence.get(userId)).toEqual(state);
  });

  it('переводит пользователя в offline и обновляет lastSeenAt', async () => {
    const { db } = createDbMock();
    const presence = new PresenceService(db);
    const at = new Date('2026-01-02T00:00:00.000Z');

    presence.setOnline(userId, lastSeenAt.toISOString());
    const state = presence.setOffline(userId, at);

    expect(state.status).toBe('offline');
    expect(state.lastSeenAt).toBe(at.toISOString());
    expect(await presence.getLastSeen(userId)).toBe(at.toISOString());
  });

  it('читает lastSeenAt из БД, если состояния в памяти нет', async () => {
    const mock = createDbMock({ select: [() => [{ lastSeenAt }]] });
    const presence = new PresenceService(mock.db);

    expect(await presence.getLastSeen(userId)).toBe(lastSeenAt.toISOString());
  });

  it('сохраняет lastSeenAt при выходе', async () => {
    const mock = createDbMock({ update: [() => [{}]] });
    const presence = new PresenceService(mock.db);
    const at = new Date('2026-01-03T00:00:00.000Z');

    await presence.persistLastSeen(userId, at);

    const set = mock.queries.find((query) => query.calls.has('set'));
    expect(set?.calls.get('set')?.[0]).toEqual([{ lastSeenAt: at }]);
  });
});
