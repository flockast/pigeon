import { shallowRef } from 'vue';
import {
  browserNotificationsSupported,
  notificationPermission,
  requestNotificationPermission,
} from './browserNotifications';
import { pushApi } from '../api/pushApi';

const STORAGE_KEY = 'pigeon-notifications';

function storedEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

function saveEnabled(value: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, value ? 'on' : 'off');
  } catch {
    // Приватный режим браузера может запретить запись — состояние живёт в памяти.
  }
}

function urlBase64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = `${value}${padding}`.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let index = 0; index < raw.length; index += 1) {
    bytes[index] = raw.charCodeAt(index);
  }
  return bytes;
}

// Один экземпляр состояния на приложение: тумблер и процесс видят одно и то же значение.
const enabled = shallowRef(storedEnabled());
const permission = shallowRef(notificationPermission());
const busy = shallowRef(false);
const error = shallowRef<string | null>(null);
const pushActive = shallowRef(false);

async function subscribeToPush(): Promise<void> {
  pushActive.value = false;
  if (!browserNotificationsSupported() || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js');
    const { publicKey } = await pushApi.publicKey();
    const current = await registration.pushManager.getSubscription();
    const subscription =
      current ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToBytes(publicKey),
      }));
    const json = subscription.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      throw new Error('Браузер вернул неполную подписку');
    }
    await pushApi.subscribe({
      endpoint: json.endpoint,
      keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
    });
    pushActive.value = true;
  } catch {
    error.value = 'Push недоступен — уведомления будут только в открытой вкладке';
  }
}

async function removePushSubscription(): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration('/sw.js');
    const subscription = await registration?.pushManager.getSubscription();
    if (!subscription) return;
    await pushApi.unsubscribe({ endpoint: subscription.endpoint }).catch(() => undefined);
    await subscription.unsubscribe();
  } catch {
    // Отписка best-effort: локальное состояние всё равно выключается.
  }
}

export function useNotificationSettings() {
  async function enable(): Promise<void> {
    if (busy.value) return;
    busy.value = true;
    error.value = null;
    try {
      const next = await requestNotificationPermission();
      permission.value = next;
      if (next !== 'granted') {
        error.value =
          next === 'denied'
            ? 'Разрешите уведомления в настройках браузера'
            : 'Уведомления не разрешены';
        return;
      }

      enabled.value = true;
      saveEnabled(true);
      await subscribeToPush();
    } catch {
      error.value = 'Не удалось включить уведомления';
    } finally {
      busy.value = false;
    }
  }

  async function disable(): Promise<void> {
    enabled.value = false;
    pushActive.value = false;
    error.value = null;
    saveEnabled(false);
    await removePushSubscription();
  }

  function toggle(): void {
    if (busy.value) return;
    void (enabled.value ? disable() : enable());
  }

  return { enabled, permission, busy, error, pushActive, enable, disable, toggle };
}

export type NotificationSettings = ReturnType<typeof useNotificationSettings>;
