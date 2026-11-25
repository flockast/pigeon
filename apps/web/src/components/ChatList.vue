<script setup lang="ts">
import { computed } from 'vue';
import type { ChatSummaryDto } from '@pigeon/shared';

const props = defineProps<{
  chats: ChatSummaryDto[];
  activeChatId: string | null;
}>();

const emit = defineEmits<{
  select: [chatId: string];
}>();

const sorted = computed(() =>
  [...props.chats].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
);
</script>

<template>
  <ul class="chat-list">
    <li v-for="chat in sorted" :key="chat.id">
      <button
        class="chat-list-item"
        :class="{ 'chat-list-item-active': chat.id === activeChatId }"
        type="button"
        @click="emit('select', chat.id)"
      >
        <span class="chat-list-name">{{ chat.participant.username }}</span>
        <span class="chat-list-preview">{{
          chat.lastMessage?.body ?? 'Сообщений пока нет'
        }}</span>
        <span v-if="chat.unreadCount > 0" class="chat-list-unread mono">
          {{ chat.unreadCount }}
        </span>
      </button>
    </li>
  </ul>
</template>

<style scoped>
.chat-list {
  flex: 1;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.chat-list-item {
  position: relative;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 2px var(--space-2);
  width: 100%;
  padding: var(--space-3) var(--space-4);
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
  text-align: left;
}

.chat-list-item:hover {
  background: var(--accent-soft);
}

.chat-list-item-active {
  background: var(--accent-soft);
  box-shadow: inset 3px 0 0 var(--accent);
}

.chat-list-name {
  font-weight: 600;
}

.chat-list-preview {
  grid-column: 1 / -1;
  overflow: hidden;
  color: var(--muted);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-list-unread {
  align-self: center;
  min-width: 22px;
  padding: 2px 6px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--surface);
  text-align: center;
}
</style>
