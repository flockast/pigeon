# Socket.IO контракт

Namespace: `/` (по умолчанию). Транспорт: Socket.IO v4. CORS — `CORS_ORIGIN`, `credentials: true`.

## Подключение

Клиент обязан передать access-token:

```ts
io(url, {
  auth: { token: accessToken },
  transports: ['websocket', 'polling'],
});
```

Gateway в `handleConnection` проверяет JWT. При ошибке соединение отклоняется событием `connect_error` с `{ message: 'Unauthorized' }`.

После успешного подключения сервер:
1. вступает в комнату `user:<userId>`;
2. вступает во все комнаты `chat:<chatId>` пользователя;
3. рассылает `presence:update` со статусом `online` собеседникам;
4. выставляет `deliveredAt` для сообщений получателя, у которых он `NULL`, и рассылает `message:delivered`.

## События

### `message:send` → ack

Клиент → сервер.

```ts
{ chatId: string; body: string } // body: 1..4000 символов
```

Ack (callback последним аргументом):

```ts
{ ok: true; message: MessageDto }
| { ok: false; error: { code: string; message: string } }
```

Сервер проверяет участие в чате, сохраняет сообщение в БД, затем эмитит `message:new` в комнату `chat:<chatId>` и в `user:<id>` каждого участника (включая отправителя) и возвращает ack. user-комнаты нужны для чатов, созданных уже после подключения собеседника. Клиент не дублирует сообщение, если получил и ack, и `message:new` — дедупликация по `id`.

После ack сервер best-effort отправляет Web Push получателю, у которого нет активных сокетов в `user:<id>`. Push не меняет ack и не добавляет новых socket-событий.

### `message:new`

Сервер → комната чата и user-комнаты его участников.

```ts
{ message: MessageDto }
```

### `chat:read` → ack

Клиент → сервер. Отправляется при открытии чата и при получении новых сообщений в открытом чате.

```ts
{ chatId: string; upToMessageId: string }
```

Ack: `{ ok: true } | { ok: false; error }`.

Сервер выставляет `readAt = now()` для всех сообщений чата от собеседника с `createdAt <= createdAt(upToMessageId)` либо с `id = upToMessageId` и `readAt IS NULL`, затем эмитит `message:read`. Явное условие по `id` нужно из-за округления timestamp до миллисекунд.

### `message:read`

Сервер → комната чата и user-комнаты его участников.

```ts
{ chatId: string; upToMessageId: string; userId: string; at: string }
```

### `presence:update`

Сервер → комнаты `user:<id>` собеседников.

```ts
{ userId: string; status: 'online' | 'offline'; lastSeenAt: string }
```

`lastSeenAt` при `online` — предыдущее время последнего выхода из БД; при `offline` — текущее время.

### `error`

Сервер → конкретный socket при ошибке, не привязанной к ack.

```ts
{ code: string; message: string }
```

## Комнаты

| Комната | Кто вступает | Для чего |
|---|---|---|
| `user:<userId>` | сам пользователь (все его вкладки) | presence и адресные уведомления |
| `chat:<chatId>` | участники чата | новые сообщения, delivered, read |
| `user:<userId>` | сам пользователь | presence, а также дубли событий чата для чатов, созданных после подключения |

## Порядок и идемпотентность

1. Сохранение в БД всегда предшествует эмиту.
2. `deliveredAt` и `readAt` выставляет только сервер.
3. Все мутации статусов идемпотентны: повторный `chat:read` не меняет уже заполненный `readAt`.
4. При переподключении клиент заново загружает список чатов и историю активного чата через REST; сокет не хранит историю в памяти между переподключениями.
5. Процесс уведомлений дедуплицирует `message:new` по `message.id`: событие приходит и в комнату чата, и в user-комнату. Свои сообщения и сообщения открытого чата уведомлений не создают; видимая вкладка показывает toast, скрытая — системное уведомление, офлайн-получатель — Web Push.

## Коды ошибок

| code | Когда |
|---|---|
| `UNAUTHORIZED` | нет/невалидный JWT в handshake |
| `FORBIDDEN` | пользователь не участник чата |
| `VALIDATION_ERROR` | невалидный `body` или `chatId` |
| `NOT_FOUND` | чат/сообщение не найдено |
