# 05 — Socket.IO gateway

**Цель:** живые сообщения, статусы и присутствие по `docs/socket-events.md`.

**Шаги:**
1. `ChatGateway` с `handleConnection`: проверка JWT из `handshake.auth.token`, вход в `user:<id>` и комнаты чатов.
2. `message:send` с ack: валидация → сохранение → `message:new` в комнату чата → ack.
3. `chat:read` с ack: `markRead` → `message:read`.
4. `PresenceService`: online/offline, рассылка `presence:update` собеседникам, досылка `message:delivered` при подключении.
5. `error` event и обработка исключений.

**Критерии приёмки:** Два клиента обмениваются сообщениями; ack содержит сохранённое сообщение; статусы delivered/read приходят без перезагрузки; при отключении собеседник видит offline.
