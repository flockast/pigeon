# REST API контракт

Base URL: `/api` (глобальный префикс Nest). Формат тела — JSON. Все даты — ISO 8601 UTC.

## Общие правила

- Валидация через `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
- Ошибки: `{ "statusCode": number, "message": string | string[], "error": string }`.
- Если не указано иное, все эндпоинты требуют `Authorization: Bearer <accessToken>`.
- Refresh-cookie: `httpOnly`, `sameSite: lax`, `path: /api/auth`, `secure` в prod.

## Авторизация

### `POST /auth/register` `@Public()`

Тело: `{ "username": string, "password": string }`

Ответ `201`:
```json
{ "user": { "id": "uuid", "username": "alice", "createdAt": "..." }, "accessToken": "jwt" }
```

Ошибки: `409` — имя занято; `400` — невалидные данные.

### `POST /auth/login` `@Public()`

Тело: `{ "username": string, "password": string }`

Ответ `200`: такой же, как register. Неверные данные → `401`.

### `POST /auth/refresh` `@Public()`

Тело пустое. Берёт refresh-cookie, проверяет хеш и срок, отзывает старую запись, создаёт новую.

Ответ `200`: `{ "user": {...}, "accessToken": "jwt" }` + новая cookie. Ошибка → `401`.

### `POST /auth/logout`

Отзывает текущую refresh-запись и очищает cookie. Ответ `204`.

### `GET /auth/me`

Ответ `200`: `{ "id": "uuid", "username": "alice", "createdAt": "..." }`.

## Пользователи

### `GET /users?search=al`

Возвращает до 20 пользователей, кроме текущего, с префиксным совпадением по `username`.

Ответ `200`:
```json
[
  { "id": "uuid", "username": "alice", "status": "online", "lastSeenAt": "..." }
]
```

`status` и `lastSeenAt` берутся из in-memory presence-сервиса; при отсутствии записи — `offline` и значение из `users.lastSeenAt`.

## Чаты

### `GET /chats`

Ответ `200`:
```json
[
  {
    "id": "uuid",
    "participant": { "id": "uuid", "username": "bob" },
    "lastMessage": { "id": "uuid", "body": "**привет**", "createdAt": "...", "senderId": "uuid" } | null,
    "unreadCount": 2,
    "updatedAt": "..."
  }
]
```

Сортировка: по `updatedAt` (время последнего сообщения или создания чата) по убыванию.

### `POST /chats`

Тело: `{ "username": "bob" }`

Идемпотентно: если чат с этим пользователем уже есть — возвращается он (`200`), иначе создаётся новый (`201`).

Ответ: `{ "id": "uuid", "participant": { "id": "uuid", "username": "bob" }, "createdAt": "..." }`.

Ошибки: `404` — пользователь не найден; `400` — попытка создать чат с собой.

## Сообщения

### `GET /chats/:chatId/messages`

Возвращает последние 50 сообщений чата в хронологическом порядке (старые → новые).

Ответ `200`:
```json
[
  {
    "id": "uuid",
    "chatId": "uuid",
    "senderId": "uuid",
    "body": "**жирный** текст",
    "deliveredAt": "..." | null,
    "readAt": "..." | null,
    "createdAt": "..."
  }
]
```

Ошибки: `404` — чат не найден; `403` — пользователь не участник чата.

## Уведомления (Web Push)

Все три эндпоинта требуют JWT. Если на сервере не задан полный набор VAPID-ключей, push отключён: `public-key` и `subscribe` отвечают `503` с сообщением «Web Push не настроен на сервере», остальные каналы уведомлений продолжают работать.

### `GET /notifications/push/public-key`

Ответ `200`:
```json
{ "publicKey": "base64url-ключ-VAPID" }
```

### `POST /notifications/push/subscribe`

Тело — результат `PushSubscription.toJSON()` браузера:
```json
{ "endpoint": "https://push.example.com/...", "keys": { "p256dh": "...", "auth": "..." } }
```

Ответ `204`. Подписка сохраняется (upsert по `endpoint`) и перепривязывается к текущему пользователю: это позволяет сменить аккаунт без рассинхрона подписок. Ошибки: `400` — невалидный `endpoint` или ключи; `503` — push не настроен.

### `POST /notifications/push/unsubscribe`

Тело: `{ "endpoint": "https://push.example.com/..." }`. Ответ `204`. Удаляет подписку только текущего пользователя; чужие `endpoint` не затрагиваются. Работает даже при отключённом push.

## Healthcheck

### `GET /health` `@Public()`

Ответ `200`: `{ "status": "ok", "database": "up" }`. Если БД недоступна — `503` с `"database": "down"`.
