# 03 — Пользователи и чаты (REST)

**Цель:** поиск собеседников, идемпотентное создание 1:1, список чатов.

**Шаги:**
1. `UsersService.search(prefix, excludeUserId)` — до 20 результатов, статус из PresenceService.
2. `ChatsService.create(currentUserId, username)` — ищем/создаём чат с двумя участниками в транзакции; запрет чата с собой.
3. `ChatsService.listForUser` — один запрос с last message и unread count (без N+1).
4. DTO и контроллеры строго по `docs/api-contract.md`.
5. Unit-тесты на идемпотентность и запрет чата с собой.

**Критерии приёмки:** `GET /users?search=` и `GET/POST /chats` соответствуют контракту; повторный POST возвращает 200 и тот же `id`.
