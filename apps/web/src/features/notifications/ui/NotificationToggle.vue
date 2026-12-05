<script setup lang="ts">
import { computed } from 'vue';
import { useNotificationSettings } from '../model/usePushNotifications';

const { enabled, permission, busy, error, toggle } = useNotificationSettings();

const label = computed(() =>
  enabled.value ? 'Выключить уведомления' : 'Включить уведомления',
);
const hint = computed(() =>
  permission.value === 'denied'
    ? 'Разрешите уведомления в настройках браузера'
    : error.value,
);
</script>

<template>
  <div class="notification-toggle">
    <button
      class="notification-toggle-button"
      type="button"
      :aria-label="label"
      :aria-pressed="enabled"
      :title="label"
      :disabled="busy"
      @click="toggle"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          d="M18 9a6 6 0 0 0-12 0c0 6-2.5 6.5-2.5 8.5h17C20.5 15.5 18 15 18 9ZM10 21h4"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <circle v-if="enabled" cx="19" cy="5" r="3" fill="var(--accent)" />
      </svg>
    </button>
    <p v-if="hint" class="notification-toggle-hint" role="status">{{ hint }}</p>
  </div>
</template>

<style scoped>
.notification-toggle {
  position: relative;
  flex: none;
}

.notification-toggle-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: transparent;
  color: var(--ink);
  cursor: pointer;
}

.notification-toggle-button:hover:not(:disabled) {
  background: var(--code-bg);
}

.notification-toggle-button:disabled {
  cursor: wait;
  opacity: 0.6;
}

.notification-toggle-hint {
  position: absolute;
  top: 46px;
  right: 0;
  z-index: 10;
  width: 240px;
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--muted);
  font-size: 12px;
  line-height: 1.5;
}
</style>
