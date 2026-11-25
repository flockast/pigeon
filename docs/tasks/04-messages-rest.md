# 04 — История сообщений (REST)

**Цель:** сохранение и выборка последних 50 сообщений чата.

**Шаги:**
1. `MessagesService.save(chatId, senderId, body)` с проверкой участия и длины body.
2. `MessagesService.list(chatId, userId, limit = 50)` — выборка в хронологическом порядке.
3. `MessagesService.markDelivered/markRead` — идемпотентные обновления по `docs/db-schema.md`.
4. `GET /chats/:chatId/messages` по контракту; 403 для не-участника.
5. Unit-тесты на лимит 50 и идемпотентность markRead.

**Критерии приёмки:** История возвращается в правильном порядке; не-участник получает 403; повторное markRead не меняет `readAt`.
