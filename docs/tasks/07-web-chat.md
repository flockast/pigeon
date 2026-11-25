# 07 — Интерфейс чата

**Цель:** поиск людей, список чатов, беседа, отправка markdown, статусы.

**Шаги:**
1. `UserSearch.vue`: префиксный поиск с `AbortController` в watch; клик создаёт/открывает чат.
2. `ChatList.vue`, `ChatWindow.vue`, `MessageBubble.vue`, `MessageComposer.vue`, `PresenceBadge.vue`.
3. `MarkdownMessage.vue` + `utils/markdown.ts`: `markdown-it(html:false)` → `DOMPurify` → `v-html`.
4. `socket/useSocket.ts`: один инстанс, подписки на `message:new`, `message:read`, `message:delivered`, `presence:update`; вызов action-ов стоуров.
5. `stores/messages.ts`: оптимистичные сообщения, дедупликация по id, failed/draft.
6. Открытие чата отправляет `chat:read` с последним видимым messageId.

**Критерии приёмки:** Полный сценарий из `docs/testing.md` проходит вручную; markdown безопасен; непрочитанные и присутствие обновляются без перезагрузки.
