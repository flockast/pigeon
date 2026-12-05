import {
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, eq } from 'drizzle-orm';
import type { PushSubscribePayload } from '@pigeon/shared';
import webpush, { WebPushError, type PushSubscription } from 'web-push';
import { DATABASE, type Database } from '../database/database.module';
import { pushSubscriptions } from '../database/schema';

export interface PushNotificationPayload {
  title: string;
  body: string;
  icon?: string;
  data?: Record<string, unknown>;
}

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly publicKey?: string;
  private readonly privateKey?: string;
  private readonly subject?: string;
  private vapidReady = false;

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    config: ConfigService,
  ) {
    this.publicKey = config.get<string>('VAPID_PUBLIC_KEY');
    this.privateKey = config.get<string>('VAPID_PRIVATE_KEY');
    this.subject = config.get<string>('VAPID_SUBJECT');
  }

  onModuleInit(): void {
    if (!this.publicKey || !this.privateKey || !this.subject) return;
    try {
      webpush.setVapidDetails(this.subject, this.publicKey, this.privateKey);
      this.vapidReady = true;
    } catch {
      this.logger.warn('Некорректные VAPID-ключи: Web Push отключён');
    }
  }

  getPublicKey(): string {
    if (!this.vapidReady || !this.publicKey) {
      throw new ServiceUnavailableException('Web Push не настроен на сервере');
    }
    return this.publicKey;
  }

  async subscribe(userId: string, payload: PushSubscribePayload): Promise<void> {
    this.assertPushEnabled();
    await this.db
      .insert(pushSubscriptions)
      .values({
        userId,
        endpoint: payload.endpoint,
        p256dh: payload.keys.p256dh,
        auth: payload.keys.auth,
      })
      .onConflictDoUpdate({
        target: pushSubscriptions.endpoint,
        set: {
          userId,
          p256dh: payload.keys.p256dh,
          auth: payload.keys.auth,
          createdAt: new Date(),
        },
      });
  }

  async unsubscribe(userId: string, endpoint: string): Promise<void> {
    await this.db
      .delete(pushSubscriptions)
      .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
  }

  /** Рассылка best-effort: ошибки push-сервиса не должны ломать отправку сообщения. */
  async notify(userId: string, notification: PushNotificationPayload): Promise<void> {
    if (!this.vapidReady) return;

    const subscriptions = await this.db
      .select()
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.userId, userId));
    const body = JSON.stringify(notification);

    await Promise.all(
      subscriptions.map(async (row) => {
        const subscription: PushSubscription = {
          endpoint: row.endpoint,
          keys: { p256dh: row.p256dh, auth: row.auth },
        };
        try {
          await webpush.sendNotification(subscription, body);
        } catch (error) {
          if (error instanceof WebPushError && [404, 410].includes(error.statusCode)) {
            await this.removeSubscription(row.id);
            return;
          }
          this.logger.warn(
            `Не удалось доставить push: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }),
    );
  }

  private assertPushEnabled(): void {
    if (!this.vapidReady) {
      throw new ServiceUnavailableException('Web Push не настроен на сервере');
    }
  }

  private async removeSubscription(id: string): Promise<void> {
    await this.db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, id));
  }
}
