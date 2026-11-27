# Задача 10: рефакторинг `apps/web` под Feature-Sliced Design

## Цель

Перевести фронтенд с плоской структуры (`api/`, `stores/`, `components/`, `views/`, ...) на классический FSD без изменения поведения, дизайна и контрактов REST/Socket.

## Что сделано

- Добавлены слои `app`, `processes`, `pages`, `widgets`, `features`, `entities`, `shared`; алиасы `@app … @shared` прописаны в `vite.config.ts` и `tsconfig.app.json`. Точка входа — `/src/app/main.ts`.
- `shared`: HTTP-клиент (`apiToken`, `ApiError`, refresh-on-401), `renderMarkdown` + `markdown.scss`, UI `ConfirmDialog`, `MessengerIcon`, `MarkdownMessage`.
- `entities`: `session` (auth store + `Credentials`), `user`, `chat` (store, `filterChats`, `ChatList`), `message` (store, `UiMessage`, статусы, `ChatWindow`, `MessageBubble`, `MessageComposer`), `presence`, `socket` (чистый транспорт, один instance).
- Убраны скрытые зависимости `entity → entity`: `applyNewMessage`, `applyRead`, `addPending` принимают `currentUserId`/`senderId` аргументами.
- `processes/session` и `processes/messaging` содержат жизненный цикл сокета и кросс-сущностные подписки; монтируются один раз из `app/App.vue`.
- Выделены фичи: `auth/login|register|logout`, `chat/syncActiveChat|selectChat|openWithUser`, `message/send`, `theme`, `userSearch`.
- `ChatView` разрезан на `widgets/chat/ChatSidebar.vue`, `widgets/chat/ChatPanel.vue` и тонкую `pages/chat/ChatPage.vue`. Разметка и стили сохранены; добавлен общий контекст ошибки страницы (`provideChatError`).
- Ленивые импорты роутера и guard обновлены на новые пути; `presence` store остался write-only, как и было.
- Обновлены `docs/frontend.md`, `docs/architecture.md`, `docs/testing.md`; добавлен `app/lib/fsdBoundaries.spec.ts`.

## Сохранение пользовательских правок

Рабочие правки пользователя (`MessageBubble.vue` — статусы иконками, `e2e/full-flow.spec.ts` — жёсткие селекторы, docs) не откатывались: файлы перенесены вместе с содержимым. Логика статусов вынесена в `entities/message/model/messageStatus.ts` без изменения разметки, цветов и ARIA.

## Проверки

- `npm run typecheck` — зелёный.
- `npm run lint` — зелёный.
- `npm run test` — зелёный (API 16 тестов, Web 50 тестов включая guard и тесты пустых полей/подсказок формы входа).
- `npm run build` — зелёный (включая production-сборку Vite).
- `npm run test:e2e` — зелёный (5 сценариев при запущенных dev-серверах и `npm run db:seed`).

## Вне скоупа

- REST/socket-контракты и схема БД не менялись; `packages/shared` остался контрактным пакетом.
- Новые зависимости не добавлялись: контроль границ — через `index.ts`, ревью и тест-guard.
