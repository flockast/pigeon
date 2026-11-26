# Frontend: Vue 3 + TypeScript + SCSS

## Стек

Vue 3.5, `<script setup lang="ts">`, vue-router 4, Pinia 3, Vite 7, SCSS (sass), markdown-it 15, DOMPurify 3, socket.io-client 4, Vitest 3, Playwright.

## Дизайн-план (проход 3: гибрид Vercel / ChatGPT)

Тот же строгий каркас, но ощущение свежее: нейтральная иерархия поверхностей, основные кнопки чёрные в светлой теме и белые в тёмной. Акцент — приглушённый зелёный, добавляющий лёгкое ощущение TUI поверх моноширинного интерфейса; сигнальным он остаётся только в активных состояниях и кнопке отправки. Ориентир — Vercel и ChatGPT: точные линейки, много воздуха, никаких градиентов и декоративных карточек.

**Цвета (светлая тема):**
- `--canvas: #F6F6F6` — фон сайдбара;
- `--surface: #FFFFFF` — поверхность чата и фон пузырей;
- `--ink: #121316` — текст и фон primary-кнопки;
- `--ink-hover: #2B2E34` — hover primary-кнопки;
- `--accent: #167A57` — focus-ring, активный таб, непрочитанные, иконка-голубь, каретка полей ввода и кнопка отправки;
- `--accent-hover: #0F6246` — hover кнопки отправки;
- `--accent-soft: #E7F4EE` — подсветка активного чата, focus-ring поля и кнопки «назад»;
- `--muted: #666A72` — второстепенный текст;
- `--line: rgba(18,19,22,.08)`, `--line-strong: rgba(18,19,22,.20)` — границы обычного и своего пузыря;
- `--danger: #C4463B`, `--code-bg: rgba(18,19,22,.06)`, `--overlay: rgba(10,10,11,.42)`.

**Цвета (тёмная тема):** `--canvas: #0B0B0C`, `--surface: #121214`, `--ink: #ECECEE`, `--ink-hover: #FFFFFF`, `--accent: #6FD39E`, `--accent-hover: #8CE3B6`, `--accent-soft: #12261D`, `--muted: #8E9197`, `--line: rgba(255,255,255,.10)`, `--line-strong: rgba(255,255,255,.24)`, `--danger: #FF8B82`, `--code-bg: rgba(255,255,255,.08)`, `--overlay: rgba(0,0,0,.72)`. Настоящий near-black; зелёный приглушён, чтобы не превращаться в acid-green; компоненты по-прежнему знают только токены.

**Сообщения:** оба пузыря на `--surface`, различаются выравниванием и границей (`--line` / `--line-strong`); радиус 12 px. Own-специфика в markdown удалена — код и цитаты оформляются одинаково для всех сообщений.

**Плотность и детали:** радиус 10 px у обычных кнопок и полей, границы 1 px, пункты чатов по 10 px вертикального padding, контакты 52 px. Активный чат — мягкая подсветка и штрих 2 px. Поле ввода — «пилюля» 52 px с радиусом 26 px; при многострочном вводе оно растёт до 160 px, сохраняя тот же радиус, а системный resize-grip отключён. Кнопка отправки — акцентный круг 40×40 внутри поля с отступом 10 px справа и 6 px снизу. Кнопка выхода в шапке — иконка 44×44 с `aria-label`; в диалоге подтверждения «Выйти» остаётся текстовой.

**Типографика:** CaskaydiaCove Nerd Font Mono (семейство CSS `CaskaydiaCove NFM`) для всего интерфейса, времени, имён в шапке, статусов и кода. Файлы Regular и SemiBold лежат в `public/fonts` вместе с лицензией SIL OFL 1.1; внешних запросов к Google Fonts нет. Шкала: 12/13/14/16/20/28 px. Длинные строки сообщений ограничены 68 символами.

**Лейаут:** две колонки — левая панель (320 px) с шапкой «иконка-силуэт голубя + @username», табами «Чаты / Контакты», фильтром и списком, правая отдана беседе. Сообщения идут по краям общего контейнера без центрального «столбца».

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
public/fonts/
├── CaskaydiaCoveNerdFontMono-Regular.ttf
├── CaskaydiaCoveNerdFontMono-SemiBold.ttf
└── LICENSE-CaskaydiaCove.txt
```

## Границы компонентов

- `AuthForm` — общая форма входа/регистрации; владеет полями и переключателем видимости пароля (`type=password` ↔ `text`, кнопка с `aria-pressed`, иконка расположена внутри поля), эмитит `submit`.
- `ChatView` — coordinator: загружает чаты/историю при выборе чата, отправляет `chat:read`, держит активную вкладку и оба фильтра, не владеет сообщениями.
- `SidebarTabs` — только переключение вкладок через `defineModel<SidebarTab>()` и `role="tablist"`.
- `ChatList` — только список уже отфильтрованных чатов; получает `chats` props и эмитит `select`.
- `ContactsList` — владеет поиском всех пользователей: дебаунс, отмена прошлого запроса, состояния загрузки/ошибки; эмитит `select` с username.
- `ChatWindow` — прокрутка и группировка сообщений по дате на всю ширину панели; владеет DOM-ссылкой на контейнер прокрутки. По `chatId` и числу сообщений (включая `immediate`) прокручивает ленту к концу; смена `deliveredAt`/`readAt` ленту не дёргает.
- `MessageComposer` — владеет textarea, круглой кнопкой внутри поля и отправкой по Enter (Shift+Enter — перенос строки); черновик привязан через `defineModel`. Textarea растёт по содержимому от 52 до 160 px, системный resize-grip отключён (`resize: none`), после 160 px включается внутренняя прокрутка; кнопка остаётся в правом нижнем углу поля.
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

## Мобильный вид

- На ширине ≤768 px список чатов и чат занимают отдельные экраны: выбор чата скрывает сайдбар, кнопка «назад» в шапке возвращает к списку.
- «Назад» — SVG-chevron влево (`m15 18-6-6 6-6`) с `aria-label="К списку чатов"`, хит-зона 44×44, без видимой рамки; на десктопе скрыта. Кнопка выделена мягкой подложкой `--accent-soft` и цветом иконки `--accent`, при hover используется `--code-bg`.
- При открытии чата лента сразу прокручена к последнему сообщению; то же происходит при переключении чата и при поступлении нового сообщения.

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
