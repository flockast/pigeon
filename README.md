# Pigeon

Мессенджер с личными чатами. Frontend: Vue 3 + TypeScript + SCSS. Backend: NestJS + PostgreSQL + Drizzle. Live-события: Socket.IO.

## Быстрый старт

```bash
cp .env.example .env
npm install
npm run docker:up          # только PostgreSQL
npm run db:migrate
npm run db:seed            # alice / bob и демо-чат
npm run dev                # API :3000, Web :5174
```

Полный стек в контейнерах:

```bash
docker compose up --build  # Web :8080, API :3000, Postgres :5432
```

## Полезные команды

| Команда | Назначение |
|---|---|
| `npm run typecheck` | Проверка типов всех workspace |
| `npm run lint` | ESLint |
| `npm run test` | Unit-тесты API (Jest) и web (Vitest) |
| `npm run test:e2e` | Playwright-сценарии (нужен запущенный API; на macOS 13 — системный Chrome) |
| `npm run db:generate` | Генерация миграции Drizzle после изменения схемы |
| `npm run db:migrate` | Применение миграций |

## Документация

- [AGENTS.md](AGENTS.md) — правила для агентов и definition of done
- [docs/product.md](docs/product.md) — требования и границы MVP
- [docs/architecture.md](docs/architecture.md) — структура и потоки данных
- [docs/db-schema.md](docs/db-schema.md) — схема БД и инварианты
- [docs/api-contract.md](docs/api-contract.md) — REST API
- [docs/socket-events.md](docs/socket-events.md) — события Socket.IO
- [docs/frontend.md](docs/frontend.md) — компоненты, стейт, стили, markdown
- [docs/testing.md](docs/testing.md) — тесты и демо-данные
- [docs/tasks/](docs/tasks/) — пошаговые задачи с критериями приёмки
