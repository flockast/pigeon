# 01 — Фундамент API

**Цель:** NestJS-приложение с валидацией env, БД и healthcheck.

**Шаги:**
1. `main.ts`: `ValidationPipe`, глобальный префикс `api`, CORS с credentials, exception filter.
2. `ConfigModule` + zod-валидатор всех переменных из `.env.example`.
3. `DatabaseModule`: один Drizzle-client (`postgres`), provider `DATABASE`, корректное закрытие в `onModuleDestroy`.
4. `schema.ts` и первая drizzle-миграция (`0000_init.sql`) по `docs/db-schema.md`.
5. `HealthController`: GET `/health` проверяет `SELECT 1`.

**Критерии приёмки:** `npm run db:migrate` применяет миграцию; `/health` возвращает `{"status":"ok","database":"up"}`; при недоступной БД — 503.
