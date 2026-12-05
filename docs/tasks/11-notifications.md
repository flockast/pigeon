# Задача 11 — уведомления трёх уровней

## Цель

Сообщения должны уведомлять получателя не только счётчиком непрочитанных: добавить toast в открытом приложении, системное уведомление браузера и Web Push, когда сайт закрыт. Пользователь выбрал все три канала сразу.

## Решённые вопросы

- **Включение:** один тумблер-колокольчик в шапке сайдбара. По клику запрашивается `Notification.requestPermission()`, включаются системные уведомления и, если браузер и сервер готовы, подписывается Push. При отказе в разрешении остаются только toasts; при недоступности Push браузерные уведомления продолжают работать.
- **Отправка Push:** только получателю без активного сокета (`user:<userId>` пуст). Онлайн-клиент уже получил `message:new`, поэтому дублей нет.
- **VAPID-ключи:** опциональны. Без полного набора `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` API стартует, `GET /notifications/push/public-key` и `POST /notifications/push/subscribe` отвечают `503`, остальные уведомления работают.

## Маршрутизация одного сообщения

| Ситуация | Канал |
|---|---|
| своё сообщение или открытый чат | ничего (чат уже помечен прочитанным) |
| вкладка видна | toast снизу справа |
| вкладка скрыта, тумблер включён | системное уведомление браузера |
| нет активного сокета | Web Push с сервера |

Канал выбирается один. `message:new` приходит и в комнату чата, и в user-комнату, поэтому процесс уведомлений дедуплицирует по `message.id`; store toasts тоже дедуплицирует и держит не более трёх элементов с авто-закрытием через 5 с.

## BACKEND (`apps/api`)

- Новая зависимость `web-push` и типы `@types/web-push` — обоснованы реальной отправкой push; других зависимостей нет.
- Env: три VAPID-поля в zod-валидаторе (пустая строка приравнивается к отсутствию), `.env.example` и `docker-compose.yml`.
- Схема: таблица `push_subscriptions` (`userId` FK → `users.id` CASCADE, уникальный `endpoint`, `p256dh`, `auth`, `createdAt`), индекс по `userId`. Миграция `0001_smart_nightmare.sql` сгенерирована `npm run db:generate`.
- Feature-модуль `NotificationsModule` (контроллер + сервис + DTO), зарегистрирован в `AppModule` и импортирован в `GatewayModule`.
- REST: `GET /notifications/push/public-key`, `POST /notifications/push/subscribe`, `POST /notifications/push/unsubscribe`. DTO валидируются `class-validator`, защищены глобальным `JwtAuthGuard`, владельца подписки определяет `@CurrentUser()`.
- `ChatGateway.onMessageSend` после сохранения и socket-эмитов best-effort вызывает `NotificationsService.notify()` для получателя без сокета. Ошибки отправки логируются и не влияют на ack; подписки с ответом `404/410` удаляются. Новых socket-событий нет.

## FRONTEND (`apps/web`)

- `entities/notification`: тип `NotificationToast` и Pinia-store (`shallowRef`, `computed`, дедупликация, лимит 3).
- `features/notifications`: `ToastStack.vue`, `NotificationToggle.vue`, `browserNotifications.ts` (разрешение, безопасный внутренний URL), `usePushNotifications.ts` (единое состояние тумблера, SW-регистрация, `pushManager.subscribe/unsubscribe`, вызовы REST), `pushApi.ts`.
- `processes/notifications`: второй подписчик `useSocket().subscribe()`; выбирает канал по автору, активному чату и `document.hidden`; монтируется из `App.vue`. При выходе из аккаунта `App.vue` снимает push-подписку.
- `public/sw.js`: обработчики `push` и `notificationclick`, только внутренние ссылки вида `/chat/<uuid>` (проверка origin), фокус существующей вкладки или `openWindow`.
- nginx: `Cache-Control: no-cache` для `/sw.js`.
- Состояние включения — `localStorage['pigeon-notifications']`; access-token по-прежнему только в памяти Pinia.
- Новых frontend-зависимостей нет.

## Дизайн

Только существующие токены (`--canvas`, `--surface`, `--ink`, `--muted`, `--line`, `--accent`), моноширинная типографика, тосты снизу справа (на мобильных — на всю ширину с `safe-area-inset-bottom`), радиус `--radius`, одна строка имени и обрезанный текст, кнопка закрытия 44×44 с `aria-label`, `role="status"` + `aria-live="polite"`, без переноса фокуса, `prefers-reduced-motion`. Проверка на шаблонность: нет кремово-терракоты, acid-green на чёрном, одинаковых карточек, ALL-CAPS eyebrow, градиентов.

## Тесты

- Unit API: VAPID on/off, `503` без ключей, upsert подписки, отписка только своего `endpoint`, отправка и чистка по `410`, подавление ошибок сети, валидация DTO.
- Unit Web: store (дедупликация/лимит/закрытие), browser notifications (разрешение, безопасный URL, показ), тумблер (отказ, успех, деградация Push, отписка), `ToastStack` (открытие/закрытие/таймер), процесс (своё сообщение, открытый чат, видимая/скрытая вкладка, дедупликация).
- E2E `notifications.spec.ts`: toast в закрытом чате и переход по клику, системное уведомление в скрытой вкладке со stub `Notification`, тумблер с моком `pushManager` и перехватом REST.
- Реальную доставку Web Push через внешний push-сервис локально проверить нельзя — вне скоупа.

## Проверки и результат

`npm run typecheck`, `npm run lint`, `npm run test`, `npm run test:e2e`, `npm run db:migrate` — выполнены, зелёные.

## Вне скоупа

- Терминирование TLS для production Push: nginx слушает только HTTP; HTTPS должен обеспечиваться балancer/proxy вне репозитория (localhost является исключением браузера).
- Горизонтальное масштабирование presence/rooms и общая проверка онлайн-состояния между несколькими инстансами API (сейчас проверка сокетов in-memory).
- Настройки по каждому чату, история уведомлений, звук и группировка системных уведомлений.
