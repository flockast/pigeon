<script setup lang="ts">
import { shallowRef, toRef } from 'vue';
import type { ChatSummaryDto } from '@pigeon/shared';
import { ChatWindow, MessageComposer, type UiMessage } from '@entities/message';
import { PresenceBadge } from '@entities/presence';
import { useSelectChat } from '@features/chat/selectChat';
import { useSendMessage } from '@features/message/send';
import { useChatError } from '../model/errorContext';

const props = defineProps<{
  chat: ChatSummaryDto | null;
  chatId: string | null;
  messages: UiMessage[];
  currentUserId: string;
}>();

const { backToChats } = useSelectChat();
const { setError } = useChatError();
const draft = shallowRef('');
const { send } = useSendMessage(draft, toRef(() => props.chatId), setError);
</script>

<template>
  <section class="chat-page-main">
    <template v-if="chat">
      <header class="chat-header">
        <button
          class="chat-header-back"
          type="button"
          aria-label="К списку чатов"
          title="К списку чатов"
          @click="backToChats"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              d="m15 18-6-6 6-6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <div class="chat-header-person">
          <strong>{{ chat.participant.username }}</strong>
          <PresenceBadge
            :status="chat.participant.status"
            :last-seen-at="chat.participant.lastSeenAt"
          />
        </div>
      </header>

      <ChatWindow :chat-id="chatId" :messages="messages" :current-user-id="currentUserId" />
      <MessageComposer v-model="draft" @send="send" />
    </template>

    <div v-else class="chat-page-empty">
      <p>Выберите чат или откройте собеседника во вкладке «Контакты».</p>
    </div>
  </section>
</template>

<style scoped>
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
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: var(--radius);
  background: var(--accent-soft);
  color: var(--accent);

  &:hover {
    background: var(--code-bg);
    color: var(--ink);
  }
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
  .chat-header {
    padding: 0 var(--space-4);
  }

  .chat-header-back {
    display: inline-flex;
    flex: 0 0 auto;
  }
}
</style>
