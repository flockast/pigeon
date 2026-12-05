import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';
import type { MessageDto } from '@pigeon/shared';
import { useNotifications } from './useNotifications';

const stubs = vi.hoisted(() => ({
  chats: {
    activeChatId: null as string | null,
    items: [] as Array<{ id: string; participant: { id: string; username: string } }>,
  },
  notificationStore: { push: vi.fn() },
  settings: { enabled: { value: true } },
  showBrowserNotification: vi.fn(),
  safeChatUrl: (url: string) => url,
}));

vi.mock('@entities/session', () => ({
  useAuthStore: () => ({ user: { id: 'me' } }),
}));
vi.mock('@entities/chat', () => ({ useChatsStore: () => stubs.chats }));
vi.mock('@entities/notification', () => ({ useNotificationStore: () => stubs.notificationStore }));
vi.mock('@features/notifications', () => ({
  useNotificationSettings: () => stubs.settings,
  showBrowserNotification: stubs.showBrowserNotification,
  safeChatUrl: stubs.safeChatUrl,
}));
vi.mock('@entities/socket', () => ({
  useSocket: () => ({
    subscribe: (handlers: { onMessageNew?: (payload: { message: MessageDto }) => void }) => {
      onMessageNew = handlers.onMessageNew;
      return vi.fn();
    },
  }),
}));

let onMessageNew: ((payload: { message: MessageDto }) => void) | undefined;

const message: MessageDto = {
  id: 'm1',
  chatId: 'chat-1',
  senderId: 'bob',
  body: 'привет',
  deliveredAt: null,
  readAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

function mountProcess(): void {
  const Host = defineComponent({
    setup() {
      useNotifications();
      return () => null;
    },
  });
  mount(Host);
}

function setHidden(value: boolean): void {
  Object.defineProperty(document, 'hidden', { configurable: true, value });
}

beforeEach(() => {
  onMessageNew = undefined;
  stubs.chats.activeChatId = null;
  stubs.chats.items = [{ id: 'chat-1', participant: { id: 'bob', username: 'bob' } }];
  stubs.notificationStore.push.mockClear();
  stubs.showBrowserNotification.mockClear();
  stubs.settings.enabled.value = true;
  setHidden(false);
});

afterEach(() => {
  setHidden(false);
});

describe('useNotifications', () => {
  it('не уведомляет про свои сообщения и открытый чат', () => {
    mountProcess();

    onMessageNew?.({ message: { ...message, senderId: 'me' } });
    stubs.chats.activeChatId = 'chat-1';
    onMessageNew?.({ message });

    expect(stubs.notificationStore.push).not.toHaveBeenCalled();
    expect(stubs.showBrowserNotification).not.toHaveBeenCalled();
  });

  it('показывает toast в видимой вкладке', () => {
    mountProcess();

    onMessageNew?.({ message });

    expect(stubs.notificationStore.push).toHaveBeenCalledWith(message, 'bob');
    expect(stubs.showBrowserNotification).not.toHaveBeenCalled();
  });

  it('показывает системное уведомление в скрытой вкладке', () => {
    setHidden(true);
    mountProcess();

    onMessageNew?.({ message });

    expect(stubs.notificationStore.push).not.toHaveBeenCalled();
    expect(stubs.showBrowserNotification).toHaveBeenCalledWith('bob', 'привет', '/chat/chat-1');
  });

  it('не дублирует системное уведомление при повторе message:new', () => {
    setHidden(true);
    mountProcess();

    onMessageNew?.({ message });
    onMessageNew?.({ message });

    expect(stubs.showBrowserNotification).toHaveBeenCalledTimes(1);
  });

  it('не показывает системное уведомление, если тумблер выключен', () => {
    stubs.settings.enabled.value = false;
    setHidden(true);
    mountProcess();

    onMessageNew?.({ message });

    expect(stubs.showBrowserNotification).not.toHaveBeenCalled();
    expect(stubs.notificationStore.push).not.toHaveBeenCalled();
  });
});
