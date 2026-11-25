# Frontend: Vue 3 + TypeScript + SCSS

## Стек

Vue 3.5, `<script setup lang="ts">`, vue-router 4, Pinia 3, Vite 7, SCSS (sass), markdown-it 15, DOMPurify 3, socket.io-client 4, Vitest 3, Playwright.

## Дизайн-план (проход 1)

Тема — «голубиная почта»: не милый голубь, а рабочий стол диспетчера почтовой станции. Спокойная прохладная палитра, точные линейки, никаких «карточек RADIUS 16 с мягкой тенью».

**Цвета:**
- `--ink: #102A33` — основной текст и тёмные панели;
- `--canvas: #E9EFEC` — фон приложения;
- `--surface: #F7FAF8` — поверхность чата;
- `--accent: #176B62` — активные действия и свои сообщения;
- `--accent-soft: #D3E6DF` — подсветка активного чата;
- `--muted: #5C7373` — второстепенный текст;
- `--danger: #B4473C` — ошибки.

**Типографика:** Manrope для интерфейса, IBM Plex Mono только для времени и технических статусов («доставлено», «прочитано»). Шкала: 12/13/14/16/20/28 px. Длинные строки сообщений ограничены 68 символами.

**Лейаут:** две колонки — левая панель объединяет поиск людей и список чатов, правая отдана беседе. Элементы списка — строки с волосяной разделительной линией, активная строка отмечается левой полосой в 3 px, а не карточкой. Сообщения асимметричны: свои — справа заливкой `--accent`, чужие — слева на `--surface`.

**Принципы:** визуальная структура — информация (линии разделяют диалоги, моношрифт помечает время); один выразительный элемент — тонкая «нить переписки» вертикальная линия в поле беседы с точками у каждой группы сообщений по дате; одно анимированное событие при первом входе (короткий «взмах крыла» значка), остальное движение — только ответ на действие пользователя.

**Проверка на шаблонность:** нет кремового фона с терракотой, нет acid-green, нет одинаковых карточек, нет ALL-CAPS eyebrow, нет декоративных градиентов и «→» в конце кнопок. Цвет и линия несут смысл, а не украшение.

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
├── components/ChatList.vue, ChatWindow.vue, MessageBubble.vue,
│            MessageComposer.vue, UserSearch.vue, MarkdownMessage.vue,
│            PresenceBadge.vue
├── utils/markdown.ts        # renderMarkdown(raw): safe HTML
└── styles/tokens.scss, reset.scss, main.scss
```

## Границы компонентов

- `ChatView` — coordinator: загружает чаты/историю при выборе чата, отправляет `chat:read`, не владеет сообщениями.
- `ChatList` — только список; получает `chats` props и эмитит `select`.
- `ChatWindow` — прокрутка и группировка сообщений по дате; владеет DOM-ссылкой на контейнер прокрутки.
- `MessageComposer` — владеет textarea и отправкой по Enter (Shift+Enter — перенос строки); черновик привязан через `defineModel`.
- `ChatView` — coordinator отправки: держит черновик, добавляет оптимистичное сообщение, по ack подтверждает или возвращает текст в черновик.
- `MarkdownMessage` — владеет только безопасным HTML: `computed(() => DOMPurify.sanitize(md.render(props.body)))`.
- `UserSearch` — владеет запросом, отменяет предыдущий fetch через `AbortController` в `watch` с cleanup.

Связь: props вниз, типизированные `defineEmits` вверх. Сокет доступен только через `useSocket()`, который вызывает action-ы Pinia.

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

## Состояние и переподключение

- Access-token хранится в `shallowRef` внутри `auth` store; при перезагрузке страницы `restore()` вызывает `/auth/refresh`.
- `restore()` дедуплицирует параллельные вызовы (router-guard, `onMounted`, 401-перехватчик): одновременно выполняется только один `refresh`.
- `http` повторяет запрос после 401 только один раз; `/auth/refresh`, `/auth/login`, `/auth/register` и `/auth/logout` исключены из авто-ретрая, иначе неудачный refresh вызывал бы сам себя. Гость без cookie получает один ожидаемый `401` от `/auth/refresh` и попадает на `/login`.
- `useSocket()` открывает `connected` (shallowRef) для индикатора «на связи / соединение…» в боковой панели.
- `useSocket()` подключается только когда есть access-token; на `connect` заново вступает в комнаты и перезагружает активную историю.
- Оптимистичная отправка: `messages` store добавляет сообщение с `id = temp:<uuid>` и помечает `pending`; ack заменяет temp-id на серверный, ошибка — помечает `failed` и оставляет текст в черновике.
- Дедупликация по серверному `id`, если ack и `message:new` пришли почти одновременно.

## Адаптив и доступность

- До 768 px: одна колонка, список чатов сменяется беседой, кнопка «Назад».
- Видимый фокус `:focus-visible` на всех интерактивных элементах.
- `prefers-reduced-motion: reduce` отключает единственную анимацию значка.
- Контраст основного текста не ниже 4.5:1; интерактивные зоны не менее 40 px.
