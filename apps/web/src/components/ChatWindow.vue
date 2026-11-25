<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import type { UiMessage } from '../stores/messages';
import MessageBubble from './MessageBubble.vue';

const props = defineProps<{
  messages: UiMessage[];
  currentUserId: string;
}>();

const scrollRef = useTemplateRef<HTMLElement>('scroll');

const groups = computed(() => {
  const grouped = new Map<string, UiMessage[]>();
  for (const message of props.messages) {
    const label = new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'long',
    }).format(new Date(message.createdAt));
    const bucket = grouped.get(label) ?? [];
    bucket.push(message);
    grouped.set(label, bucket);
  }
  return [...grouped.entries()].map(([label, messages]) => ({ label, messages }));
});

watch(
  () => props.messages.length,
  async () => {
    await nextTick();
    const element = scrollRef.value;
    if (element) element.scrollTop = element.scrollHeight;
  },
);
</script>

<template>
  <div ref="scroll" class="chat-window">
    <div class="chat-window-thread">
      <section v-for="group in groups" :key="group.label" class="chat-window-group">
        <h2 class="chat-window-date mono">{{ group.label }}</h2>
        <div
          v-for="message in group.messages"
          :key="message.id"
          class="chat-window-row"
          :class="{ 'chat-window-row-own': message.senderId === currentUserId }"
        >
          <MessageBubble
            :message="message"
            :own="message.senderId === currentUserId"
          />
        </div>
      </section>

      <p v-if="groups.length === 0" class="chat-window-empty">
        Сообщений пока нет. Напишите первое.
      </p>
    </div>
  </div>
</template>

<style scoped>
.chat-window {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-5);
}

.chat-window-thread {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  max-width: 860px;
  margin: 0 auto;
}

.chat-window-thread::before {
  position: absolute;
  top: 0;
  bottom: 0;
  left: -18px;
  width: 1px;
  background: var(--line);
  content: '';
}

.chat-window-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.chat-window-date {
  align-self: center;
  margin: 0;
  padding: 2px var(--space-2);
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  color: var(--muted);
}

.chat-window-row {
  display: flex;
}

.chat-window-row-own {
  justify-content: flex-end;
}

.chat-window-empty {
  margin: 0;
  color: var(--muted);
  text-align: center;
}
</style>
