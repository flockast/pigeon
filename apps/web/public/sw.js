/* Service worker для Web Push: только показ и открытие чата. */

const CHAT_PATH = /^\/chat\/[0-9a-f-]{36}$/;

function sameOrigin(raw) {
  try {
    return new URL(raw, self.location.origin).origin === self.location.origin;
  } catch {
    return false;
  }
}

function internalChatUrl(raw) {
  try {
    const url = new URL(typeof raw === 'string' ? raw : '/chat', self.location.origin);
    if (url.origin !== self.location.origin || !CHAT_PATH.test(url.pathname)) return '/chat';
    return url.pathname;
  } catch {
    return '/chat';
  }
}

self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = {};
    }
  }

  const title = typeof payload.title === 'string' && payload.title ? payload.title : 'Pigeon';
  const body = typeof payload.body === 'string' ? payload.body : 'Новое сообщение';
  const data = payload.data && typeof payload.data === 'object' ? payload.data : {};
  const chatId = typeof data.chatId === 'string' ? data.chatId : 'all';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/favicon.svg',
      data: { url: internalChatUrl(data.url) },
      tag: `chat:${chatId}`,
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = internalChatUrl(event.notification.data && event.notification.data.url);

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      const existing = clients.find((client) => client.url && sameOrigin(client.url));
      if (existing && typeof existing.focus === 'function') {
        return existing.focus().then(() => existing.navigate(url));
      }
      return self.clients.openWindow(url);
    }),
  );
});
