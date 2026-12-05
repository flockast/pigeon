# Схема базы данных (Drizzle / PostgreSQL)

Файл схемы — `apps/api/src/database/schema.ts`. Миграции — `apps/api/src/database/migrations/`. Любое изменение схемы сопровождается `npm run db:generate` и обновлением этого документа.

## Таблицы

### `users`

| Колонка | Тип | Ограничения | Назначение |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Идентификатор пользователя |
| `username` | `varchar(20)` | UNIQUE, NOT NULL | Логин, сохранён в нижнем регистре |
| `passwordHash` | `text` | NOT NULL | bcryptjs hash |
| `lastSeenAt` | `timestamptz` | NOT NULL, default `now()` | Время последнего отключения/запуска |
| `createdAt` | `timestamptz` | NOT NULL, default `now()` | Дата регистрации |

`username` нормализуется: `trim().toLowerCase()`. Формат: `^[a-z0-9_]{3,20}$`.

### `refresh_tokens`

| Колонка | Тип | Ограничения | Назначение |
|---|---|---|---|
| `id` | `uuid` | PK | Идентификатор записи |
| `userId` | `uuid` | FK → `users.id`, ON DELETE CASCADE | Владелец токена |
| `tokenHash` | `text` | NOT NULL, UNIQUE | SHA-256 от случайного токена |
| `expiresAt` | `timestamptz` | NOT NULL | Срок действия |
| `revokedAt` | `timestamptz` | NULL | Время отзыва (ротация/logout) |
| `createdAt` | `timestamptz` | NOT NULL, default `now()` | Дата выдачи |

Индекс: `(userId)` для быстрого поиска активных токенов.

### `chats`

| Колонка | Тип | Ограничения | Назначение |
|---|---|---|---|
| `id` | `uuid` | PK | Идентификатор чата |
| `createdAt` | `timestamptz` | NOT NULL, default `now()` | Дата создания |

Для 1:1 у чата ровно два участника — инвариант поддерживается сервисом, а не БД (проверка в `ChatsService.create`).

### `chat_participants`

| Колонка | Тип | Ограничения | Назначение |
|---|---|---|---|
| `chatId` | `uuid` | FK → `chats.id`, ON DELETE CASCADE | Чат |
| `userId` | `uuid` | FK → `users.id`, ON DELETE CASCADE | Участник |
| `joinedAt` | `timestamptz` | NOT NULL, default `now()` | Дата добавления |

PRIMARY KEY: `(chatId, userId)`. Индекс по `(userId)` для выборки чатов пользователя.

### `messages`

| Колонка | Тип | Ограничения | Назначение |
|---|---|---|---|
| `id` | `uuid` | PK | Идентификатор сообщения |
| `chatId` | `uuid` | FK → `chats.id`, ON DELETE CASCADE | Чат |
| `senderId` | `uuid` | FK → `users.id` | Отправитель |
| `body` | `text` | NOT NULL, length 1..4000 | Сырой текст/markdown |
| `deliveredAt` | `timestamptz` | NULL | Когда получатель был подключён |
| `readAt` | `timestamptz` | NULL | Когда получатель открыл чат |
| `createdAt` | `timestamptz` | NOT NULL, default `now()` | Дата отправки |

Индекс: `(chatId, createdAt DESC)` для выборки последних сообщений. Индекс: `(chatId, readAt)` для подсчёта непрочитанных.

> Ограничение MVP: статусы относятся к единственному получателю 1:1. Для групповых чатов нужна отдельная таблица `message_receipts`.

### `push_subscriptions`

| Колонка | Тип | Ограничения | Назначение |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Идентификатор подписки |
| `userId` | `uuid` | FK → `users.id`, ON DELETE CASCADE | Владелец подписки |
| `endpoint` | `text` | NOT NULL, UNIQUE | Адрес push-сервиса браузера |
| `p256dh` | `text` | NOT NULL | Ключ шифрования полезной нагрузки |
| `auth` | `text` | NOT NULL | Секрет аутентификации push-сервиса |
| `createdAt` | `timestamptz` | NOT NULL, default `now()` | Дата создания/обновления подписки |

Индексы: уникальный по `(endpoint)` (upsert при повторной подписке) и обычный по `(userId)` (выборка подписок получателя). При ответе push-сервиса `404/410` запись удаляется.

## Инварианты

1. `username` уникален в нижнем регистре.
2. Чат 1:1 содержит ровно двух разных пользователей; пара `(userIdA, userIdB)` уникальна.
3. Отправитель сообщения является участником чата.
4. `readAt >= deliveredAt`, если оба заполнены.
5. Непрочитанное = сообщения в чате, где `senderId <> currentUserId AND readAt IS NULL`.
6. Один `endpoint` подписки Web Push принадлежит ровно одному пользователю; при повторной подписке владелец переопределяется.

## Миграции

```bash
npm run db:generate   # drizzle-kit генерирует SQL из schema.ts
npm run db:migrate    # применяет миграции к DATABASE_URL
```

Имена миграций — нумерованные, например `0000_init.sql`. Не редактируем применённые миграции вручную: создаём новую. Текущие: `0000_init.sql`, `0001_smart_nightmare.sql` (таблица `push_subscriptions`).
