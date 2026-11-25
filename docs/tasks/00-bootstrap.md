# 00 — Bootstrap и документация

**Цель:** рабочий каркас npm workspaces и полная документация контрактов.

**Шаги:**
1. Создать `package.json` с workspaces `apps/*`, `packages/*` и скриптами из `README.md`.
2. Создать `tsconfig.base.json`, `.env.example`, `.gitignore`, `docker-compose.yml`.
3. Написать `AGENTS.md` и все файлы `docs/*.md`, включая этот чеклист.
4. Создать `packages/shared` (типы и константы контрактов), `apps/api`, `apps/web` с минимальными package.json/tsconfig.
5. Проверить `npm install` и `npm run typecheck`.

**Критерии приёмки:** Documentation отражает реальные решения; `npm install` проходит; workspace-пакеты видны (`npm ls --workspaces`).
