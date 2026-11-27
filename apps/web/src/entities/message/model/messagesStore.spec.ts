import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import type { MessageDto } from '@pigeon/shared';
import { useMessagesStore } from './messagesStore';

vi.mock('../api/messagesApi', () => ({
  messagesApi: { list: vi.fn() },
}));

const chatId = 'chat-1';
const userId = 'user-1';

function message(id: string, body = 'привет'): MessageDto {
  return {
    id,
    chatId,
    senderId: userId,
    body,
    deliveredAt: null,
    readAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('messages store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('заменяет оптимистичное сообщение по ack', () => {
    const messages = useMessagesStore();
    const tempId = messages.addPending(chatId, 'привет', userId);
    expect(messages.listFor(chatId)[0]?.pending).toBe(true);

    messages.confirm(tempId, message('server-1'));

    const stored = messages.listFor(chatId);
    expect(stored).toHaveLength(1);
    expect(stored[0]?.id).toBe('server-1');
    expect(stored[0]?.pending).toBeUndefined();
  });

  it('не добавляет дубликат по server id', () => {
    const messages = useMessagesStore();
    const first = message('server-1');

    messages.upsert(first);
    messages.upsert({ ...first, deliveredAt: '2026-01-01T00:01:00.000Z' });

    const stored = messages.listFor(chatId);
    expect(stored).toHaveLength(1);
    expect(stored[0]?.deliveredAt).toBe('2026-01-01T00:01:00.000Z');
  });

  it('помечает неудачную отправку и возвращает черновик', () => {
    const messages = useMessagesStore();
    const tempId = messages.addPending(chatId, 'текст для повтора', userId);

    const draft = messages.fail(tempId);

    expect(draft).toBe('текст для повтора');
    expect(messages.listFor(chatId)[0]?.failed).toBe(true);
    expect(messages.listFor(chatId)[0]?.pending).toBe(false);
  });
});
