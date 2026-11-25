# 02 — Авторизация

**Цель:** register/login/refresh/logout/me с JWT и ротацией refresh.

**Шаги:**
1. DTO `RegisterDto`, `LoginDto` с `class-validator` (username `^[a-z0-9_]{3,20}$`, password 8..72).
2. `AuthService`: bcryptjs (cost 10), SHA-256 хеш refresh, проверка срока, отзыв старой записи и выдача новой.
3. `JwtAuthGuard` + `@Public()` + `@CurrentUser()`; `JwtModule` с access-secret/TTL.
4. Контроллер по `docs/api-contract.md`; cookie настраивается через `reply.setCookie`.
5. Unit-тесты на регистрацию, неверный пароль и повторный refresh.

**Критерии приёмки:** Все 5 эндпоинтов работают; старый refresh после ротации отклоняется; access-token не принимается после истечения.
