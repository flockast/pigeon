<script setup lang="ts">
import { computed } from 'vue';
import type { UiMessage } from '../stores/messages';
import MarkdownMessage from './MarkdownMessage.vue';

const props = defineProps<{
  message: UiMessage;
  own: boolean;
}>();

const time = computed(() =>
  new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(
    new Date(props.message.createdAt),
  ),
);

const status = computed(() => {
  if (props.message.pending) return 'отправляется';
  if (props.message.failed) return 'не отправлено';
  if (props.message.readAt) return 'прочитано';
  if (props.message.deliveredAt) return 'доставлено';
  return 'отправлено';
});
</script>

<template>
  <article class="message-bubble" :class="{ 'message-bubble-own': own }">
    <MarkdownMessage :body="message.body" :own="own" />
    <footer class="message-bubble-meta mono">
      <span>{{ time }}</span>
      <span v-if="own">{{ status }}</span>
    </footer>
  </article>
</template>

<style scoped>
.message-bubble {
  max-width: min(68ch, 86%);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
}

.message-bubble-own {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--surface);
}

.message-bubble-meta {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: var(--space-1);
  opacity: 0.72;
}
</style>
