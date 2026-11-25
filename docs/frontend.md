# Frontend: Vue 3 + TypeScript + SCSS

## Стек

Vue 3.5, `<script setup lang="ts">`, vue-router 4, Pinia 3, Vite 7, SCSS (sass), markdown-it 15, DOMPurify 3, socket.io-client 4, Vitest 3, Playwright.

## Дизайн-план (проход 1)

Тема — «голубиная почта»: не милый голубь, а рабочий стол диспетчера почтовой станции. Спокойная прохладная палитра, точные линейки, никаких «карточек RADIUS 16 с мягкой тенью».

**Цвета (светлая тема):**
- `--ink: #102A33` — основной текст и тёмные панели;
- `--canvas: #E9EFEC` — фон приложения;
- `--surface: #F7FAF8` — поверхность чата;
- `--accent: #176B62` — активные действия и свои сообщения;
- `--accent-soft: #D3E6DF` — подсветка активного чата;
- `--muted: #5C7373` — второстепенный текст;
- `--danger: #B4473C` — ошибки.

**Цвета (тёмная тема):** `--canvas: #0F1F26`, `--surface: #162C34`, `--ink: #E6F0EC`, `--accent: #5BC2AC`, `--accent-soft: #21433F`, `--muted: #93AAA8`, `--danger: #F08A7E`. Это не инверсия светлой палитры, а отдельный тёплый глубокий набор; все цвета остаются CSS-переменными, компоненты не знают про тему.

**Типографика:** Manrope для интерфейса, IBM Plex Mono только для времени, имён в шапке и технических статусов («доставлено», «прочитано»). Шкала: 12/13/14/16/20/28 px. Длинные строки сообщений ограничены 68 символами.

**Лейаут:** две колонки — левая панель (320 px) с шапкой «иконка + @username», табами «Чаты / Контакты», фильтром и списком, правая отдана беседе. Сообщения идут по краям общего контейнера без центрального «столбца»; асимметрия сохраняется за счёт прижатия своих пузырей к правому краю. Активный таб отмечается нижней полосой в 2 px, активный чат — левой полосой в 3 px, а не карточкой.

**Принципы:** визуальная структура — информация (линии разделяют диалоги, моношрифт помечает время); цвет и линия несут смысл, а не украшение; движение — только ответ на действие пользователя.

**Проверка на шаблонность:** нет кремового фона с терракотой, нет acid-green на чёрном, нет одинаковых карточек, нет ALL-CAPS eyebrow, нет декоративных градиентов и «→» в конце кнопок.

## Структура

```
src/
├── main.ts                  # createApp + Pinia + router + global styles
├── App.vue                  # <RouterView />
├── router/index.ts          # /login, /register, /chat, /chat/:chatId
├── api/client.ts            # fetch wrapper: bearer, refresh-on-401,ошибки
├── api/auth.ts, users.ts, chats.ts, messages.ts
├── socket/useSocket.ts      # единственный socket.io-client instance
├── stores/auth.ts           # accessToken (память), user, login/register/logout/restore
├── stores/chats.ts          # список чатов, activeChatId, unread
├── stores/messages.ts       # сообщения по chatId, отправка с дедупликацией
├── stores/presence.ts       # userId -> { status, lastSeenAt }
├── views/LoginView.vue, RegisterView.vue, ChatView.vue
├── components/AuthForm.vue, ChatList.vue, ChatWindow.vue, MessageBubble.vue,
│            MessageComposer.vue, MarkdownMessage.vue, PresenceBadge.vue,
│            SidebarTabs.vue, ContactsList.vue, ConfirmDialog.vue,
│            MessengerIcon.vue, ThemeToggle.vue
├── composables/useTheme.ts  # light / dark / system, localStorage
├── composables/useUserSearch.ts # дебаунс и отмена поиска пользователей
├── utils/markdown.ts        # renderMarkdown(raw): safe HTML
├── utils/sidebar.ts         # filterChats(chats, query)
└── styles/tokens.scss, reset.scss, markdown.scss, main.scss
```

## Границы компонентов

- `AuthForm` — общая форма входа/регистрации; владеет полями и переключателем видимости пароля (`type=password` ↔ `text`, кнопка с `aria-pressed`, иконка расположена внутри поля), эмитит `submit`.
- `ChatView` — coordinator: загружает чаты/историю при выборе чата, отправляет `chat:read`, держит активную вкладку и оба фильтра, не владеет сообщениями.
- `SidebarTabs` — только переключение вкладок через `defineModel<SidebarTab>()` и `role="tablist"`.
- `ChatList` — только список уже отфильтрованных чатов; получает `chats` props и эмитит `select`.
- `ContactsList` — владеет поиском всех пользователей: дебаунс, отмена прошлого запроса, состояния загрузки/ошибки; эмитит `select` с username.
- `ChatWindow` — прокрутка и группировка сообщений по дате на всю ширину панели; владеет DOM-ссылкой на контейнер прокрутки.
- `MessageComposer` — владеет textarea и отправкой по Enter (Shift+Enter — перенос строки); черновик привязан через `defineModel`.
- `ChatView` — coordinator отправки: держит черновик, добавляет оптимистичное сообщение, по ack подтверждает или возвращает текст в черновик.
- `MarkdownMessage` — владеет только безопасным HTML: `computed(() => DOMPurify.sanitize(md.render(props.body)))`; стили базового набора живут в `styles/markdown.scss`.
- `ConfirmDialog` — подтверждение выхода: `role="dialog"`, фокус на «Отмена», закрытие по Escape/фону, события `confirm`/`cancel`.
- `useTheme` — единственный источник темы; inline-скрипт в `index.html` применяет её до загрузки стилей.

Связь: props вниз, типизированные `defineEmits` вверх. Сокет доступен только через `useSocket()`, который вызывает action-ы Pinia.

## Шапка, вкладки и выход

- В шапке сайдбара — SVG-значок мессенджера и `@username` текущего пользователя; индикатор «на связи» оттуда убран (presence собеседника остаётся в шапке чата).
- Вкладка «Чаты» показывает начатые переписки, фильтр ищет по имени собеседника и тексту последнего сообщения (`filterChats`).
- Вкладка «Контакты» показывает всех пользователей через `GET /api/users?search=` с дебаунсом 180 мс и отменой предыдущего запроса. Выбор контакта создаёт/открывает чат и возвращает на вкладку «Чаты».
- Тумблер темы — иконка в шапке; выбор хранится в `localStorage['pigeon-theme']` (`light`/`dark`/`system`), по умолчанию — системная тема.
- Кнопка «Выйти» открывает диалог «Вы уверены, что хотите выйти?»; выход выполняется только по подтверждению.

## Markdown и безопасность

```ts
const md = new MarkdownIt({ html: false, linkify: true, breaks: true });
export function renderMarkdown(raw: string): string {
  return DOMPurify.sanitize(md.render(raw), {
    ADD_ATTR: ['target'],
  });
}
```

`html: false` запрещает сырой HTML уже на уровне парсера, `DOMPurify` — второй барьер. `v-html` применяется только к результату `renderMarkdown`. Ссылки открываются в новой вкладке с `rel="noopener noreferrer"` (добавляется постобработкой в `renderMarkdown`).

Стили базового набора (`styles/markdown.scss`): жирный/курсив, списки, ссылки, цитаты, инлайн- и блок-код, заголовки `h1–h4`, горизонтальная линия и переносы строк. Цвета берутся из токенов темы; для собственных сообщений есть вариант `.markdown-content-own` с контрастом на `--accent`. Подсветки синтаксиса в MVP нет.

## Состояние и переподключение

- Access-token хранится в `shallowRef` внутри `auth` store; при перезагрузке страницы `restore()` вызывает `/auth/refresh`.
- `restore()` дедуплицирует параллельные вызовы (router-guard, `onMounted`, 401-перехватчик): одновременно выполняется только один `refresh`.
- `http` повторяет запрос после 401 только один раз; `/auth/refresh`, `/auth/login`, `/auth/register` и `/auth/logout` исключены из авто-ретрая, иначе неудачный refresh вызывал бы сам себя. Гость без cookie получает один ожидаемый `401` от `/auth/refresh` и попадает на `/login`.
- `useSocket()` подключается только когда есть access-token; на `connect` заново вступает в комнаты и перезагружает активную историю. Состояние `connected` остаётся внутренним и больше не выводится в шапке.
- Оптимистичная отправка: `messages` store добавляет сообщение с `id = temp:<uuid>` и помечает `pending`; ack заменяет temp-id на серверный, ошибка — помечает `failed` и оставляет текст в черновике.
- Дедупликация по серверному `id`, если ack и `message:new` пришли почти одновременно.

## Адаптив и доступность

- До 768 px: одна колонка, список чатов сменяется беседой, кнопка «Назад».
- Видимый фокус `:focus-visible` на всех интерактивных элементах; диалог подтверждения переводит фокус на «Отмена».
- `prefers-reduced-motion: reduce` отключает анимации и переходы интерфейса.
- Контраст основного текста не ниже 4.5:1; интерактивные зоны не менее 36 px (кнопки форм — 40 px).
