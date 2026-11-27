import { describe, expect, it } from 'vitest';
import type { ChatSummaryDto } from '@pigeon/shared';
import { filterChats } from './filterChats';

const chat = (username: string, body: string): ChatSummaryDto => ({
  id: `chat-${username}`,
  participant: {
    id: `user-${username}`,
    username,
    status: 'offline',
    createdAt: '2026-01-01T00:00:00.000Z',
    lastSeenAt: '2026-01-01T00:00:00.000Z',
  },
  lastMessage: {
    id: `message-${username}`,
    senderId: `user-${username}`,
    body,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  unreadCount: 0,
  updatedAt: '2026-01-01T00:00:00.000Z',
});

describe('filterChats', () => {
  const chats = [chat('alice', 'Привет'), chat('bob', 'Пока')];

  it('пустой запрос возвращает все чаты', () => {
    expect(filterChats(chats, '  ')).toHaveLength(2);
  });

  it('ищет по имени собеседника без учёта регистра', () => {
    expect(filterChats(chats, 'BOB').map((item) => item.participant.username)).toEqual(['bob']);
  });

  it('ищет по тексту последнего сообщения', () => {
    expect(filterChats(chats, 'привет').map((item) => item.participant.username)).toEqual(['alice']);
  });
});
