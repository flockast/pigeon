/** Нативные уведомления браузера: только прямые вызовы API, без состояния приложения. */

export function browserNotificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  return browserNotificationsSupported() ? Notification.permission : 'unsupported';
}

export function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!browserNotificationsSupported()) return Promise.resolve('unsupported');
  return Notification.requestPermission();
}

/** Путь из push-полезной нагрузки принимаем только внутренним и только для чата. */
export function safeChatUrl(raw: string): string {
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin || !/^\/chat\/[0-9a-f-]{36}$/.test(url.pathname)) {
      return '/chat';
    }
    return url.pathname;
  } catch {
    return '/chat';
  }
}

export function showBrowserNotification(title: string, body: string, url: string): void {
  if (!browserNotificationsSupported() || Notification.permission !== 'granted') return;

  const notification = new Notification(title, {
    body,
    icon: '/favicon.svg',
    data: { url: safeChatUrl(url) },
  });
  notification.onclick = () => {
    window.focus();
    window.location.assign(safeChatUrl(url));
    notification.close();
  };
}
