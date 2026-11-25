# 06 — Каркас фронтенда и авторизация

**Цель:** Vite + Vue Router + Pinia, страницы входа/регистрации, восстановление сессии.

**Шаги:**
1. `main.ts`, `App.vue`, router (`/login`, `/register`, `/chat`, `/chat/:chatId`), guard на авторизацию.
2. `api/client.ts`: fetch с Bearer, при 401 — `/auth/refresh` и повтор запроса; единый parse ошибки.
3. `stores/auth.ts`: access-token в `shallowRef`, `restore()`, `login()`, `register()`, `logout()`.
4. `LoginView.vue`, `RegisterView.vue` с базовым оформлением на SCSS-токенах.
5. Vitest-тесты store и refresh flow.

**Критерии приёмки:** После перезагрузки страницы пользователь остаётся авторизованным; при истёкшем access выполняется refresh один раз; неавторизованный попадает на `/login`.
