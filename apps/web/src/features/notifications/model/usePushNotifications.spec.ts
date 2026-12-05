import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { pushApi } from '../api/pushApi';
import { useNotificationSettings } from './usePushNotifications';

vi.mock('../api/pushApi', () => ({
  pushApi: {
    publicKey: vi.fn(),
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
  },
}));

const storage = vi.hoisted(() => ({
  getItem: vi.fn(() => null as string | null),
  setItem: vi.fn(),
}));

const endpoint = 'https://push.example.com/subscription/1';
const subscription = {
  endpoint,
  unsubscribe: vi.fn().mockResolvedValue(true),
  toJSON: () => ({
    endpoint,
    keys: { p256dh: 'p256dh-key', auth: 'auth-secret' },
  }),
};

function stubNotification(permission: NotificationPermission) {
  class NotificationStub {
    static permission = permission;
    static requestPermission = vi.fn().mockResolvedValue(permission);
  }
  vi.stubGlobal('Notification', NotificationStub);
}

function stubServiceWorker() {
  const getSubscription = vi.fn().mockResolvedValue(null);
  const registration = {
    pushManager: {
      getSubscription,
      subscribe: vi.fn().mockImplementation(async () => {
        getSubscription.mockResolvedValue(subscription);
        return subscription;
      }),
    },
  };
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      register: vi.fn().mockResolvedValue(registration),
      getRegistration: vi.fn().mockResolvedValue(registration),
    },
  });
  Object.defineProperty(window, 'PushManager', { configurable: true, value: class {} });
}

beforeEach(async () => {
  vi.stubGlobal('localStorage', storage);
  storage.getItem.mockClear();
  storage.setItem.mockClear();
  await useNotificationSettings().disable();
  vi.mocked(pushApi.publicKey).mockReset();
  vi.mocked(pushApi.subscribe).mockReset();
  vi.mocked(pushApi.unsubscribe).mockReset();
  vi.mocked(pushApi.publicKey).mockResolvedValue({ publicKey: 'AQID' });
  vi.mocked(pushApi.subscribe).mockResolvedValue();
  vi.mocked(pushApi.unsubscribe).mockResolvedValue();
  subscription.unsubscribe.mockClear();
  stubServiceWorker();
  stubNotification('granted');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useNotificationSettings', () => {
  it('не включает уведомления при отказе в разрешении', async () => {
    stubNotification('denied');
    const settings = useNotificationSettings();

    settings.toggle();
    await vi.waitFor(() => expect(settings.busy.value).toBe(false));

    expect(settings.enabled.value).toBe(false);
    expect(settings.error.value).toContain('Разрешите');
    expect(pushApi.publicKey).not.toHaveBeenCalled();
  });

  it('одним тумблером включает браузерные уведомления и подписывает Push', async () => {
    const settings = useNotificationSettings();

    settings.toggle();
    await vi.waitFor(() => expect(settings.pushActive.value).toBe(true));

    expect(settings.enabled.value).toBe(true);
    expect(pushApi.subscribe).toHaveBeenCalledWith({
      endpoint,
      keys: { p256dh: 'p256dh-key', auth: 'auth-secret' },
    });
    expect(storage.setItem).toHaveBeenCalledWith('pigeon-notifications', 'on');
  });

  it('сохраняет браузерные уведомления, когда Push недоступен', async () => {
    vi.mocked(pushApi.publicKey).mockRejectedValueOnce(new Error('503'));
    const settings = useNotificationSettings();

    settings.toggle();
    await vi.waitFor(() => expect(settings.busy.value).toBe(false));

    expect(settings.enabled.value).toBe(true);
    expect(settings.pushActive.value).toBe(false);
    expect(settings.error.value).toContain('Push недоступен');
  });

  it('отписывает Push и сбрасывает флаг', async () => {
    const settings = useNotificationSettings();
    settings.toggle();
    await vi.waitFor(() => expect(settings.pushActive.value).toBe(true));

    settings.toggle();
    await vi.waitFor(() => expect(pushApi.unsubscribe).toHaveBeenCalledWith({ endpoint }));

    expect(settings.enabled.value).toBe(false);
    expect(subscription.unsubscribe).toHaveBeenCalledTimes(1);
    expect(storage.setItem).toHaveBeenCalledWith('pigeon-notifications', 'off');
  });
});
