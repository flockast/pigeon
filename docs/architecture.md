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
| `GatewayModule` (`@WebSocketGateway`) | Аутентификация handshake, rooms, события sending/read/presence |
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

`useSocket()` из `entities/socket` — единственное место создания сокета; транспорт не знает про стоуры. Подписки и вызовы action-ов вынесены в `processes/session` и `processes/messaging` (монтируются из `app/App.vue`), фичи и страницы используют transports через публичные API. Компоненты слушают reactive-состояние стоуров и не общаются с сокетом напрямую. Фронтенд разделён на слои FSD: `app → processes → pages → widgets → features → entities → shared`, импорты только вниз, guard в `app/lib/fsdBoundaries.spec.ts`.

## Границы безопасности

- Access-token: JWT, 15 минут, хранится только в памяти; передаётся в `Authorization: Bearer` и в `handshake.auth.token`.
- Refresh-token: случайная строка, хешируется (SHA-256), хранится в `refresh_tokens`, отдаётся в `httpOnly; SameSite=Lax; Path=/api/auth; Secure` (только в prod), живёт 7 дней, ротируется при каждом обновлении.
- Пароль: bcryptjs, cost 10.
- Входящие DTO валидируются `class-validator` (`whitelist: true, forbidNonWhitelisted: true`).
- Markdown рендерится только на клиенте: `markdown-it` → `DOMPurify.sanitize()` → `v-html`. На сервере хранится исходный текст.
- CORS разрешён только `CORS_ORIGIN` с `credentials: true`.

## Ограничения MVP

- Один процесс API: presence и rooms живут в памяти процесса. При горизонтальном масштабировании потребуется Redis-adapter — вне скоупа.
- Один socket на вкладку; несколько вкладок одного пользователя считаются одним присутствием, но получают события в обеих (общая комната `user:<id>`).
- История ограничена 50 сообщениями на чат.
