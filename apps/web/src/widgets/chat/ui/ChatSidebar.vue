<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { useAuthStore } from '@entities/session';
import { ChatList, filterChats, useChatsStore } from '@entities/chat';
import { LogoutButton } from '@features/auth/logout';
import { NotificationToggle } from '@features/notifications';
import { useOpenWithUser } from '@features/chat/openWithUser';
import { useSelectChat } from '@features/chat/selectChat';
import { ThemeToggle } from '@features/theme';
import { ContactsList } from '@features/userSearch';
import { MessengerIcon } from '@shared/ui';
import SidebarTabs from './SidebarTabs.vue';
import { useChatError } from '../model/errorContext';
import type { SidebarTab } from '../model/types';

const auth = useAuthStore();
const chats = useChatsStore();
const { setError } = useChatError();
const { openUser } = useOpenWithUser(setError);
const { selectChat } = useSelectChat();

const activeTab = shallowRef<SidebarTab>('chats');
const chatsQuery = shallowRef('');
const contactsQuery = shallowRef('');
const visibleChats = computed(() => filterChats(chats.items, chatsQuery.value));

async function onSelectUser(username: string): Promise<void> {
  const opened = await openUser(username);
  if (!opened) return;
  chatsQuery.value = '';
  activeTab.value = 'chats';
}
</script>

<template>
  <aside class="chat-page-sidebar">
    <header class="sidebar-header">
      <div class="sidebar-identity">
        <MessengerIcon />
        <span class="sidebar-username mono">@{{ auth.user?.username }}</span>
      </div>
      <div class="sidebar-actions">
        <NotificationToggle />
        <ThemeToggle />
        <LogoutButton />
      </div>
    </header>

    <SidebarTabs v-model="activeTab" />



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
        @select="selectChat"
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
      <ContactsList :query="contactsQuery" @select="onSelectUser" />
    </template>
  </aside>
</template>

<style scoped>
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

.sidebar-filter {
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--line);
}

.sidebar-filter .field-input {
  min-height: 38px;
}

.sidebar-empty {
  margin: 0;
  padding: var(--space-5) var(--space-4);
  color: var(--muted);
  text-align: center;
}
</style>
