import { BadRequestException } from '@nestjs/common';
import type { PresenceService } from '../users/presence.service';
import type { UsersService } from '../users/users.service';
import { ChatsService } from './chats.service';
import { createDbMock } from '../../test/db.mock';

const createdAt = new Date('2026-01-01T00:00:00.000Z');
const aliceId = '11111111-1111-4111-8111-111111111111';
const bobId = '22222222-2222-4222-8222-222222222222';
const chatId = '33333333-3333-4333-8333-333333333333';

function makeService(
  options: Parameters<typeof createDbMock>[0] = {},
  target: { id: string; username: string } = { id: bobId, username: 'bob' },
) {
  const mock = createDbMock(options);
  const users = { findByUsername: jest.fn().mockResolvedValue(target) } as unknown as UsersService;
  const presence = { get: jest.fn().mockReturnValue(undefined) } as unknown as PresenceService;
  return { service: new ChatsService(mock.db, users, presence), mock, users };
}

describe('ChatsService', () => {
  it('возвращает существующий чат при повторном создании', async () => {
    const { service, mock } = makeService({
      select: [() => [{ chatId }], () => [{ createdAt }]],
    });

    const result = await service.create(aliceId, 'bob');

    expect(result.created).toBe(false);
    expect(result.chat.id).toBe(chatId);
    expect(result.chat.participant.username).toBe('bob');
    expect(mock.raw.insert).not.toHaveBeenCalled();
  });

  it('запрещает создавать чат с самим собой', async () => {
    const { service, mock } = makeService({}, { id: aliceId, username: 'alice' });

    await expect(service.create(aliceId, 'alice')).rejects.toBeInstanceOf(BadRequestException);
    expect(mock.raw.select).not.toHaveBeenCalled();
  });

  it('создаёт новый чат с двумя участниками', async () => {
    const { service, mock } = makeService({
      select: [() => [], () => [{ createdAt }]],
      insert: [() => [{ id: chatId, createdAt }], () => []],
    });

    const result = await service.create(aliceId, 'bob');

    expect(result.created).toBe(true);
    expect(result.chat.id).toBe(chatId);
    expect(mock.raw.transaction).toHaveBeenCalledTimes(1);
    const participantValues = mock.queries
      .flatMap((query) => query.calls.get('values') ?? [])
      .find(([value]) => Array.isArray(value));
    expect(participantValues?.[0]).toHaveLength(2);
  });

  it('не считает собственные сообщения непрочитанными', async () => {
    const { service } = makeService({
      select: [
        () => [{ chatId }],
        () => [{ id: chatId, createdAt }],
        () => [
          {
            chatId,
            id: bobId,
            username: 'bob',
            lastSeenAt: createdAt,
          },
        ],
        () => [createMessage()],
        () => [],
      ],
    });

    const [summary] = await service.listForUser(aliceId);
    expect(summary?.unreadCount).toBe(0);
    expect(summary?.lastMessage?.body).toBe('привет');
  });
});

function createMessage() {
  return {
    id: '44444444-4444-4444-8444-444444444444',
    chatId,
    senderId: bobId,
    body: 'привет',
    deliveredAt: null,
    readAt: null,
    createdAt,
  };
}
