import { ServiceUnavailableException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import webpush from 'web-push';
import { createDbMock } from '../../test/db.mock';
import { NotificationsService } from './notifications.service';

jest.mock('web-push', () => {
  class WebPushError extends Error {
    constructor(
      message: string,
      readonly statusCode: number,
    ) {
      super(message);
    }
  }

  return {
    __esModule: true,
    default: {
      setVapidDetails: jest.fn(),
      sendNotification: jest.fn().mockResolvedValue({ statusCode: 201 }),
    },
    WebPushError,
  };
});

const userId = '11111111-1111-4111-8111-111111111111';
const endpoint = 'https://push.example.com/subscription/1';
const subscription = {
  id: '22222222-2222-4222-8222-222222222222',
  userId,
  endpoint,
  p256dh: 'p256dh-key',
  auth: 'auth-secret',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

function makeService(
  values: Record<string, string | undefined> = {
    VAPID_PUBLIC_KEY: 'public-key',
    VAPID_PRIVATE_KEY: 'private-key',
    VAPID_SUBJECT: 'mailto:admin@example.com',
  },
  dbOptions: Parameters<typeof createDbMock>[0] = {},
) {
  const mock = createDbMock(dbOptions);
  const config = {
    get: jest.fn((key: string) => values[key]),
  } as unknown as ConfigService;
  const service = new NotificationsService(mock.db, config);
  return { service, mock, config };
}

describe('NotificationsService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('возвращает публичный ключ только после настройки VAPID', () => {
    const enabled = makeService();
    enabled.service.onModuleInit();
    expect(enabled.service.getPublicKey()).toBe('public-key');
    expect(webpush.setVapidDetails).toHaveBeenCalledWith(
      'mailto:admin@example.com',
      'public-key',
      'private-key',
    );

    const disabled = makeService({});
    disabled.service.onModuleInit();
    expect(() => disabled.service.getPublicKey()).toThrow(ServiceUnavailableException);
    expect(webpush.setVapidDetails).not.toHaveBeenCalledWith(
      undefined,
      undefined,
      undefined,
    );
  });

  it('сохраняет подписку и перепривязывает endpoint к текущему пользователю', async () => {
    const { service, mock } = makeService();
    service.onModuleInit();

    await service.subscribe(userId, {
      endpoint,
      keys: { p256dh: 'p256dh-key', auth: 'auth-secret' },
    });

    const query = mock.queries.find((candidate) => candidate.calls.has('onConflictDoUpdate'));
    expect(query?.calls.get('values')?.[0]?.[0]).toMatchObject({ userId, endpoint });
    expect(query?.calls.get('onConflictDoUpdate')).toHaveLength(1);
  });

  it('не сохраняет подписку, когда Web Push выключен', async () => {
    const { service, mock } = makeService({});

    await expect(
      service.subscribe(userId, {
        endpoint,
        keys: { p256dh: 'p256dh-key', auth: 'auth-secret' },
      }),
    ).rejects.toThrow(ServiceUnavailableException);
    expect(mock.raw.insert).not.toHaveBeenCalled();
  });

  it('отписывает только подписки текущего пользователя', async () => {
    const { service, mock } = makeService();

    await service.unsubscribe(userId, endpoint);

    expect(mock.raw.delete).toHaveBeenCalledTimes(1);
    expect(mock.queries[0]?.calls.has('where')).toBe(true);
  });

  it('не обращается к БД, когда Web Push выключен', async () => {
    const { service, mock } = makeService({});

    await service.notify(userId, { title: 'alice', body: 'привет' });

    expect(mock.raw.select).not.toHaveBeenCalled();
    expect(webpush.sendNotification).not.toHaveBeenCalled();
  });

  it('отправляет push и удаляет неактуальную подписку по 410', async () => {
    const { service, mock } = makeService(
      {
        VAPID_PUBLIC_KEY: 'public-key',
        VAPID_PRIVATE_KEY: 'private-key',
        VAPID_SUBJECT: 'mailto:admin@example.com',
      },
      { select: [() => [subscription]], delete: [() => []] },
    );
    service.onModuleInit();
    const { WebPushError } = await import('web-push');
    jest
      .mocked(webpush.sendNotification)
      .mockRejectedValueOnce(new WebPushError('Gone', 410, {}, '', endpoint));

    await expect(
      service.notify(userId, { title: 'alice', body: 'привет', data: { url: '/chat/1' } }),
    ).resolves.toBeUndefined();

    expect(webpush.sendNotification).toHaveBeenCalledWith(
      { endpoint, keys: { p256dh: 'p256dh-key', auth: 'auth-secret' } },
      JSON.stringify({ title: 'alice', body: 'привет', data: { url: '/chat/1' } }),
    );
    expect(mock.raw.delete).toHaveBeenCalledTimes(1);
  });

  it('проглотывает ошибки отправки, не ломая сценарий сообщения', async () => {
    const { service } = makeService(
      {
        VAPID_PUBLIC_KEY: 'public-key',
        VAPID_PRIVATE_KEY: 'private-key',
        VAPID_SUBJECT: 'mailto:admin@example.com',
      },
      { select: [() => [subscription]] },
    );
    service.onModuleInit();
    jest.mocked(webpush.sendNotification).mockRejectedValueOnce(new Error('сеть недоступна'));

    await expect(service.notify(userId, { title: 'alice', body: 'привет' })).resolves.toBeUndefined();
  });
});
