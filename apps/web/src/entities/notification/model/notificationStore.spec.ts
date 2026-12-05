import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import type { MessageDto } from '@pigeon/shared';
import { useNotificationStore } from './notificationStore';

function message(id: string, chatId = 'chat-1'): MessageDto {
  return {
    id,
    chatId,
    senderId: 'bob',
    body: '  привет  ',
    deliveredAt: null,
    readAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('notification store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('не дублирует сообщение и обрезает текст', () => {
    const store = useNotificationStore();

    store.push(message('m1'), 'bob');
    store.push(message('m1'), 'bob');

    expect(store.items).toHaveLength(1);
    expect(store.items[0]?.body).toBe('привет');
    expect(store.count).toBe(1);
  });

  it('держит не более трёх уведомлений, новые сверху', () => {
    const store = useNotificationStore();

    for (const id of ['m1', 'm2', 'm3', 'm4']) store.push(message(id), 'bob');

    expect(store.items.map((item) => item.id)).toEqual(['m4', 'm3', 'm2']);
  });

  it('закрывает уведомление по id и все уведомления чата', () => {
    const store = useNotificationStore();
    store.push(message('m1', 'chat-1'), 'bob');
    store.push(message('m2', 'chat-2'), 'alice');

    store.dismiss('m2');
    expect(store.items.map((item) => item.id)).toEqual(['m1']);

    store.push(message('m3', 'chat-1'), 'bob');
    store.dismissChat('chat-1');
    expect(store.items).toEqual([]);
  });
});
