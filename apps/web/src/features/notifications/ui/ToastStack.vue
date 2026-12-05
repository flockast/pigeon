<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue';
import type { NotificationToast } from '@entities/notification';

const props = defineProps<{ items: NotificationToast[] }>();
const emit = defineEmits<{
  open: [chatId: string];
  dismiss: [id: string];
}>();

const DISMISS_MS = 5000;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function syncTimers(items: NotificationToast[]): void {
  const active = new Set(items.map((item) => item.id));
  for (const [id, timer] of timers) {
    if (!active.has(id)) {
      clearTimeout(timer);
      timers.delete(id);
    }
  }
  for (const item of items) {
    if (timers.has(item.id)) continue;
    timers.set(item.id, setTimeout(() => emit('dismiss', item.id), DISMISS_MS));
  }
}

watch(() => props.items, syncTimers, { immediate: true });

onBeforeUnmount(() => {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
});
</script>

<template>
  <div
    v-if="items.length > 0"
    class="toast-stack"
    role="status"
    aria-live="polite"
    aria-label="Уведомления"
  >
    <article v-for="item in items" :key="item.id" class="toast-item">
      <button class="toast-open" type="button" @click="emit('open', item.chatId)">
        <span class="toast-sender">{{ item.senderName }}</span>
        <span class="toast-body">{{ item.body }}</span>
      </button>
      <button
        class="toast-close"
        type="button"
        aria-label="Закрыть уведомление"
        @click="emit('dismiss', item.id)"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path
            d="M6 6l12 12M18 6 6 18"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </article>
  </div>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  right: var(--space-4);
  bottom: var(--space-4);
  z-index: 20;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: min(360px, calc(100vw - 2 * var(--space-4)));
  pointer-events: none;
}

.toast-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: 12px var(--space-3);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  pointer-events: auto;
}

.toast-open {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--ink);
  text-align: left;
  cursor: pointer;
}

.toast-sender {
  font-size: 13px;
  font-weight: 600;
}

.toast-body {
  overflow: hidden;
  color: var(--muted);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.toast-close {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin: -12px -8px -12px 0;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.toast-close:hover {
  background: var(--code-bg);
  color: var(--ink);
}

@media (max-width: 768px) {
  .toast-stack {
    right: 0;
    bottom: 0;
    left: 0;
    width: 100%;
    padding: var(--space-3) var(--space-3) calc(var(--space-3) + env(safe-area-inset-bottom));
  }
}

@media (prefers-reduced-motion: reduce) {
  .toast-item,
  .toast-close {
    transition: none;
  }
}
</style>
