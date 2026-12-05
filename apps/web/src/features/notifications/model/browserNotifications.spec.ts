import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  browserNotificationsSupported,
  notificationPermission,
  requestNotificationPermission,
  safeChatUrl,
  showBrowserNotification,
} from './browserNotifications';

class NotificationStub {
  static permission: NotificationPermission = 'granted';
  static requestPermission = vi.fn().mockResolvedValue('granted');

  constructor(
    readonly title: string,
    readonly options: NotificationOptions = {},
  ) {}

  close(): void {}
}

function stubNotification(permission: NotificationPermission, calls: ReturnType<typeof vi.fn>) {
  class Stub extends NotificationStub {
    constructor(title: string, options?: NotificationOptions) {
      super(title, options);
      calls(title, options);
    }
  }
  Stub.permission = permission;
  Stub.requestPermission = vi.fn().mockResolvedValue(permission);
  vi.stubGlobal('Notification', Stub);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('браузерные уведомления', () => {
  it('сообщает о поддержке и текущем разрешении', async () => {
    const calls = vi.fn();
    stubNotification('granted', calls);

    expect(browserNotificationsSupported()).toBe(true);
    expect(notificationPermission()).toBe('granted');
    await expect(requestNotificationPermission()).resolves.toBe('granted');
  });

  it('не показывает уведомление без разрешения', () => {
    const calls = vi.fn();
    stubNotification('denied', calls);

    showBrowserNotification('alice', 'привет', '/chat/1');

    expect(calls).not.toHaveBeenCalled();
  });

  it('показывает уведомление с внутренней ссылкой', () => {
    const calls = vi.fn();
    stubNotification('granted', calls);
    const chatId = '11111111-1111-4111-8111-111111111111';

    showBrowserNotification('alice', 'привет', `/chat/${chatId}`);

    expect(calls).toHaveBeenCalledWith(
      'alice',
      expect.objectContaining({ body: 'привет', data: { url: `/chat/${chatId}` } }),
    );
  });

  it('пропускает только внутренние ссылки на чат', () => {
    const chatId = '11111111-1111-4111-8111-111111111111';

    expect(safeChatUrl(`/chat/${chatId}`)).toBe(`/chat/${chatId}`);
    expect(safeChatUrl('https://evil.example/chat')).toBe('/chat');
    expect(safeChatUrl('/users')).toBe('/chat');
  });
});
