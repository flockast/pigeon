<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ChatList from '../components/ChatList.vue';
import ChatWindow from '../components/ChatWindow.vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import ContactsList from '../components/ContactsList.vue';
import MessageComposer from '../components/MessageComposer.vue';
import MessengerIcon from '../components/MessengerIcon.vue';
import PresenceBadge from '../components/PresenceBadge.vue';
import SidebarTabs from '../components/SidebarTabs.vue';
import ThemeToggle from '../components/ThemeToggle.vue';
import { useSocket } from '../socket/useSocket';
import { useAuthStore } from '../stores/auth';
import { useChatsStore } from '../stores/chats';
import { useMessagesStore } from '../stores/messages';
import { filterChats, type SidebarTab } from '../utils/sidebar';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const chats = useChatsStore();
const messages = useMessagesStore();
const socket = useSocket();

const draft = shallowRef('');
const error = shallowRef('');
const activeTab = shallowRef<SidebarTab>('chats');
const chatsQuery = shallowRef('');
const contactsQuery = shallowRef('');
const logoutDialogOpen = shallowRef(false);
const activeMessages = computed(() => messages.listFor(chats.activeChatId));
const visibleChats = computed(() => filterChats(chats.items, chatsQuery.value));

async function syncFromRoute(): Promise<void> {
  const chatId = typeof route.params.chatId === 'string' ? route.params.chatId : null;
  if (!chatId) {
    chats.activeChatId = null;
    return;
  }

  chats.setActive(chatId);
  await messages.load(chatId);
  const last = messages.listFor(chatId).at(-1);
  if (last) await socket.readChat(chatId, last.id);
}

onMounted(async () => {
  if (!auth.isAuthenticated) await auth.restore();
  if (!auth.isAuthenticated || !auth.accessToken) {
    await router.replace('/login');
    return;
  }

  socket.connect(auth.accessToken);
  await chats.load();
  await syncFromRoute();
});

onBeforeUnmount(() => socket.disconnect());

watch(() => route.params.chatId, () => void syncFromRoute());
watch(
  () => auth.accessToken,
  (token) => {
    if (token) socket.connect(token);
  },
);

function openChat(chatId: string): void {
  void router.push(`/chat/${chatId}`);
}

async function openUser(username: string): Promise<void> {
  error.value = '';
  try {
    const chatId = await chats.openWithUser(username);
    chatsQuery.value = '';
    activeTab.value = 'chats';
    await router.push(`/chat/${chatId}`);
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Не удалось открыть чат';
  }
}

async function send(): Promise<void> {
  const body = draft.value.trim();
  const chatId = chats.activeChatId;
  if (!body || !chatId) return;

  draft.value = '';
  error.value = '';
  const tempId = messages.addPending(chatId, body);
  const ack = await socket.sendMessage({ chatId, body });

  if (ack.ok) {
    messages.confirm(tempId, ack.message);
    chats.applyNewMessage(ack.message);
    return;
  }

  const failedDraft = messages.fail(tempId);
  if (failedDraft) draft.value = failedDraft;
  error.value = ack.error.message;
}

function back(): void {
  void router.push('/chat');
}

async function logout(): Promise<void> {
  logoutDialogOpen.value = false;
  socket.disconnect();
  await auth.logout();
  await router.replace('/login');
}
</script>

<template>
  <main class="chat-page" :class="{ 'chat-page-chat-open': Boolean(chats.activeChatId) }">
    <aside class="chat-page-sidebar">
      <header class="sidebar-header">
        <div class="sidebar-identity">
          <MessengerIcon />
          <span class="sidebar-username mono">@{{ auth.user?.username }}</span>
        </div>
        <div class="sidebar-actions">
          <ThemeToggle />
          <button
            class="button button-quiet sidebar-logout"
            type="button"
            @click="logoutDialogOpen = true"
          >
            Выйти
          </button>
        </div>
      </header>

      <SidebarTabs v-model="activeTab" />

      <p v-if="error" class="chat-page-error" role="alert">{{ error }}</p>

      <template v-if="activeTab === 'chats'">
        <label class="field sidebar-filter">
          <span class="field-label">Поиск по чатам</span>
          <input
            v-model="chatsQuery"
            class="field-input"
            type="search"
            placeholder="Имя или сообщение"
            aria-label="Поиск чатов"
          />
        </label>
        <ChatList
          :chats="visibleChats"
          :active-chat-id="chats.activeChatId"
          @select="openChat"
        />
        <p v-if="visibleChats.length === 0" class="sidebar-empty">Начатых переписок нет</p>
      </template>

      <template v-else>
        <label class="field sidebar-filter">
          <span class="field-label">Поиск по контактам</span>
          <input
            v-model="contactsQuery"
            class="field-input"
            type="search"
            placeholder="Имя пользователя"
            aria-label="Поиск контактов"
          />
        </label>
        <ContactsList :query="contactsQuery" @select="openUser" />
      </template>
    </aside>

    <section class="chat-page-main">
      <template v-if="chats.activeChat">
        <header class="chat-header">
          <button class="chat-header-back" type="button" aria-label="К списку чатов" @click="back">
            ←
          </button>
          <div class="chat-header-person">
            <strong>{{ chats.activeChat.participant.username }}</strong>
            <PresenceBadge
              :status="chats.activeChat.participant.status"
              :last-seen-at="chats.activeChat.participant.lastSeenAt"
            />
          </div>
        </header>

        <ChatWindow :messages="activeMessages" :current-user-id="auth.user?.id ?? ''" />
        <MessageComposer v-model="draft" @send="send" />
      </template>

      <div v-else class="chat-page-empty">
        <p>Выберите чат или откройте собеседника во вкладке «Контакты».</p>
      </div>
    </section>

    <ConfirmDialog
      :open="logoutDialogOpen"
      title="Выйти из Pigeon?"
      message="Вы уверены, что хотите выйти?"
      confirm-label="Выйти"
      cancel-label="Отмена"
      @confirm="logout"
      @cancel="logoutDialogOpen = false"
    />
  </main>
</template>

<style scoped>
.chat-page {
  display: grid;
  grid-template-columns: 320px 1fr;
  height: 100vh;
  overflow: hidden;
}

.chat-page-sidebar {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--line);
  background: var(--canvas);
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  min-height: 64px;
  padding: 0 var(--space-3) 0 var(--space-4);
  border-bottom: 1px solid var(--line);
}

.sidebar-identity {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.sidebar-username {
  overflow: hidden;
  font-size: 14px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--space-2);
}

.sidebar-logout {
  min-height: 36px;
  padding: 0 var(--space-2);
  font-size: 13px;
}

.sidebar-filter {
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--line);
}

.sidebar-filter .field-input {
  min-height: 38px;
}

.chat-page-error {
  margin: var(--space-3) var(--space-4) 0;
  color: var(--danger);
  font-size: 13px;
}

.sidebar-empty {
  margin: 0;
  padding: var(--space-5) var(--space-4);
  color: var(--muted);
  text-align: center;
}

.chat-page-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--surface);
}

.chat-header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 64px;
  padding: 0 var(--space-5);
  border-bottom: 1px solid var(--line);
}

.chat-header-back {
  display: none;
  width: 36px;
  height: 36px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: transparent;
}

.chat-header-person {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.chat-page-empty {
  display: grid;
  flex: 1;
  place-items: center;
  color: var(--muted);
}

@media (max-width: 768px) {
  .chat-page {
    grid-template-columns: 1fr;
  }

  .chat-page-chat-open .chat-page-sidebar {
    display: none;
  }

  .chat-page:not(.chat-page-chat-open) .chat-page-main {
    display: none;
  }

  .chat-header {
    padding: 0 var(--space-4);
  }

  .chat-header-back {
    display: inline-flex;
  }
}
</style>
