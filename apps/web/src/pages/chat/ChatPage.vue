<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@entities/session';
import { useChatsStore } from '@entities/chat';
import { useMessagesStore } from '@entities/message';
import { useSyncActiveChat } from '@features/chat/syncActiveChat';
import { ChatPanel, ChatSidebar, provideChatError } from '@widgets/chat';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const chats = useChatsStore();
const messages = useMessagesStore();
const { error } = provideChatError();

const chatId = computed(() => (typeof route.params.chatId === 'string' ? route.params.chatId : null));
const activeMessages = computed(() => messages.listFor(chats.activeChatId));

useSyncActiveChat(chatId);

onMounted(async () => {
  if (!auth.isAuthenticated) await auth.restore();
  if (!auth.isAuthenticated || !auth.accessToken) {
    await router.replace('/login');
    return;
  }
  await chats.load();
});
</script>

<template>
  <main class="chat-page" :class="{ 'chat-page-chat-open': Boolean(chats.activeChatId) }">
    <ChatSidebar />
    <ChatPanel
      :chat="chats.activeChat"
      :chat-id="chats.activeChatId"
      :messages="activeMessages"
      :current-user-id="auth.user?.id ?? ''"
    />
    <p v-if="error" class="chat-page-error" role="alert">{{ error }}</p>
  </main>
</template>

<style scoped>
.chat-page {
  display: grid;
  grid-template-columns: 320px 1fr;
  height: 100vh;
  overflow: hidden;
}

.chat-page-error {
  margin: var(--space-3) var(--space-4) 0;
  color: var(--danger);
  font-size: 13px;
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
}
</style>
