import { ForbiddenException } from '@nestjs/common';
import type { ChatsService } from '../chats/chats.service';
import { MessagesService } from './messages.service';
import { createDbMock } from '../../test/db.mock';

const chatId = '33333333-3333-4333-8333-333333333333';
const messageId = '44444444-4444-4444-8444-444444444444';
const userId = '11111111-1111-4111-8111-111111111111';
const createdAt = new Date('2026-01-01T00:00:00.000Z');

function row(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: messageId,
    chatId,
    senderId: userId,
    body: '**жирный** текст',
    deliveredAt: null,
    readAt: null,
    createdAt,
    ...overrides,
  };
}

function makeService(
  options: Parameters<typeof createDbMock>[0] = {},
  isParticipant = true,
) {
  const mock = createDbMock(options);
  const chats = {
    isParticipant: jest.fn().mockResolvedValue(isParticipant),
  } as unknown as ChatsService;
  return { service: new MessagesService(mock.db, chats), mock, chats };
}

describe('MessagesService', () => {
  it('загружает не более 50 последних сообщений в хронологическом порядке', async () => {
    const rows = [row({ id: 'a' }), row({ id: 'b' })];
    const { service, mock } = makeService({
      select: [() => rows],
    });

    const result = await service.list(chatId, userId);

    expect(result).toHaveLength(2);
    expect(result.map((message) => message.id)).toEqual(['a', 'b']);
    const limit = mock.queries.find((query) => query.calls.has('limit'));
    expect(limit?.calls.get('limit')?.[0]).toEqual([50]);
  });

  it('запрещает читать чужой чат', async () => {
    const { service } = makeService({}, false);
    await expect(service.list(chatId, userId)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('markRead идемпотентен: повторный вызов не меняет сообщения', async () => {
    const readAt = new Date('2026-01-02T00:00:00.000Z');
    const { service } = makeService({
      select: [() => [row()], () => [row()]],
      update: [() => [row({ readAt })], () => []],
    });

    const first = await service.markRead(chatId, messageId, userId);
    const second = await service.markRead(chatId, messageId, userId);

    expect(first[0]?.readAt).toBe(readAt.toISOString());
    expect(second).toEqual([]);
  });
});
