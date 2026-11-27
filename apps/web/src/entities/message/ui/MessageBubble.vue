<script setup lang="ts">
import { computed } from 'vue';
import type { UiMessage } from '../model/types';
import {
  messageStatusLabels,
  messageStatusOf,
  statusCheckPaths,
} from '../model/messageStatus';
import MarkdownMessage from '@shared/ui/MarkdownMessage.vue';

const props = defineProps<{
  message: UiMessage;
  own: boolean;
}>();

const time = computed(() =>
  new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(
    new Date(props.message.createdAt),
  ),
);

const status = computed(() => messageStatusOf(props.message));
const statusLabel = computed(() => messageStatusLabels[status.value]);
const checkPaths = computed(() => statusCheckPaths(status.value));
</script>

<template>
  <article class="message-bubble" :class="{ 'message-bubble-own': own }">
    <MarkdownMessage :body="message.body" />
    <footer class="message-bubble-meta mono">
      <span class="message-bubble-time">{{ time }}</span>
      <span
        v-if="own"
        class="message-status"
        :class="`message-status-${status}`"
        role="img"
        :aria-label="statusLabel"
        :title="statusLabel"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
          <template v-if="status === 'failed'">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5.5" />
            <path d="M12 16.5h.01" />
          </template>
          <path v-for="path in checkPaths" :key="path" :d="path" />
        </svg>
      </span>
    </footer>
  </article>
</template>

<style scoped>
.message-bubble {
  max-width: min(68ch, 86%);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface);
}

.message-bubble-own {
  border-color: var(--line-strong);
}

.message-bubble-meta {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-1);
}

.message-bubble-time {
  color: var(--muted);
}

.message-status {
  display: inline-flex;
  align-items: center;
  color: var(--muted);
  line-height: 1;
}

.message-status-read {
  color: var(--accent);
}

.message-status-failed {
  color: var(--danger);
}

.message-status svg {
  display: block;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
