# Архитектура Pigeon

## Workspace (npm workspaces)

```
apps/api      NestJS, REST + Socket.IO gateway, Drizzle, PostgreSQL
apps/web      Vue 3 + Vite + Pinia + SCSS
packages/shared  типы DTO, типы socket-событий, константы имён событий
```

`packages/shared` собирается в CommonJS-пакет `dist/` перед сборкой/запуском приложений. В рантайме приложения импортируют только константы; типы импортируются через `import type` и исчезают после компиляции.

## Слои API

| Модуль | Ответственность |
|---|---|
| `ConfigModule` | Чтение и валидация env (`ConfigModule.forRoot({ isGlobal: true })` + zod-валидатор) |
| `DatabaseModule` | Один `postgres`/Drizzle client на процесс, provider `DATABASE` |
| `AuthModule` | Регистрация, логин, refresh-ротация, logout, `JwtAuthGuard`, `@Public()` |
| `UsersModule` | Поиск пользователей, сериализация публичного пользователя |
| `ChatsModule` | Создание 1:1, список чатов текущего пользователя |
| `MessagesModule` | Сохранение сообщений, история последних 50, выставление delivered/read |
| `NotificationsModule` | VAPID-ключи, подписки Web Push, best-effort отправка и чистка неактуальных endpoint |
| `GatewayModule` (`@WebSocketGateway`) | Аутентификация handshake, rooms, события sending/read/presence, вызов push для офлайн-получателя |
| `Common` | Exception filter, interceptors, pipes, декоратор `@CurrentUser()` |

Зависимости идут только от презентационного слоя к доменному. Циклических импортов между feature-модулями нет: общие сервисы выносятся в `Common` или `UsersModule` и экспортируются явно.

## Поток данных

### REST

```
Vue view → api client (fetch) → Nest controller → DTO validation → service → Drizzle → response
```

### Socket

```
Vue useSocket → socket.io-client → Gateway (JWT из handshake.auth.token)
   → message.service.create() → INSERT → room 'chat:<id>' → ack + message:new
```

Событие не эмитится до успешной транзакции. Если сохранение упало, клиент получает ack `{ ok: false, error }`, а UI сохраняет черновик в поле ввода.

### Уведомления

```
message:send → сохранение в БД → message:new в rooms
                              ├─ онлайн-получатель: toast или системное уведомление (выбор на клиенте)
                              └─ нет сокета: Gateway → NotificationsService → web-push → service worker
```

Ack отправляется до завершения push: рассылка best-effort, её ошибки не ломают отправку сообщения. Push идёт только получателю без активной user-комнаты. Подписки привязаны к аккаунту и снимаются при выходе. Без VAPID-ключей push отключён, REST отвечает `503`, два других канала работают.

## Rooms и присутствие

- При подключении клиент вступает в `user:<userId>` и во все `chat:<chatId>` своих чатов.
- `presence:update` рассылается в комнаты `user:<id>` всех собеседников пользователя, а не всем подключённым.
- На отключении фиксируется `lastSeenAt`; при повторном подключении рассылается онлайн-статус и досылаются `message:delivered` для сообщений, у которых `deliveredAt IS NULL` и получатель — этот пользователь.

## Состояние фронтенда (Pinia)

| Store | Владеет | Не владеет |
|---|---|---|
| `auth` | access-token в памяти, текущий пользователь, статус загрузки | refresh-cookie (браузер) |
| `chats` | список чатов, активный чат, непрочитанные | содержимое сообщений |
| `messages` | сообщения по `chatId`, оптимистичные ID | черновик (в `features/message/send`), статусы присутствия |
| `presence` | `userId → { status, lastSeenAt }` | сообщения |
| `notifications` | временные toasts, дедупликация по `message.id`, не более 3 | история сообщений, настройки браузера |

`useSocket()` из `entities/socket` — единственное место создания сокета; транспорт не знает про стоуры. Подписки и вызовы action-ов вынесены в `processes/session` и `processes/messaging` (монтируются из `app/App.vue`), фичи и страницы используют transports через публичные API. Компоненты слушают reactive-состояние стоуров и не общаются с сокетом напрямую. Фронтенд разделён на слои FSD: `app → processes → pages → widgets → features → entities → shared`, импорты только вниз, guard в `app/lib/fsdBoundaries.spec.ts`.

## Границы безопасности

- Access-token: JWT, 15 минут, хранится только в памяти; передаётся в `Authorization: Bearer` и в `handshake.auth.token`.
- Refresh-token: случайная строка, хешируется (SHA-256), хранится в `refresh_tokens`, отдаётся в `httpOnly; SameSite=Lax; Path=/api/auth; Secure` (только в prod), живёт 7 дней, ротируется при каждом обновлении.
- Пароль: bcryptjs, cost 10.
- Входящие DTO валидируются `class-validator` (`whitelist: true, forbidNonWhitelisted: true`).
- Markdown рендерится только на клиенте: `markdown-it` → `DOMPurify.sanitize()` → `v-html`. На сервере хранится исходный текст.
- CORS разрешён только `CORS_ORIGIN` с `credentials: true`.
- Разрешение на уведомления запрашивается только по действию пользователя (тумблер). Service worker принимает для перехода только internal `/chat/<uuid>` с тем же origin; состояние включения хранится в `localStorage`, access-token — нет.
- VAPID-ключи читаются из env; при их отсутствии приложение деградирует до toasts и системных уведомлений.

## Ограничения MVP

- Один процесс API: presence и rooms живут в памяти процесса. При горизонтальном масштабировании потребуется Redis-adapter — вне скоупа.
- Один socket на вкладку; несколько вкладок одного пользователя считаются одним присутствием, но получают события в обеих (общая комната `user:<id>`). Из-за этого `message:new` приходит дважды (комната чата + user-комната): и сообщения, и уведомления дедуплицируются по `id`.
- Проверка «получатель онлайн» для Web Push выполняется по in-memory rooms: при нескольких инстансах API нужен общий adapter/presence — вне скоупа.
- История ограничена 50 сообщениями на чат. Web Push требует HTTPS в проде (localhost — исключение); TLS терминируется вне репозитория.
