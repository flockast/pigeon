<script setup lang="ts">
import { computed } from 'vue';
import type { PresenceStatus } from '@pigeon/shared';

const props = defineProps<{
  status?: PresenceStatus;
  lastSeenAt?: string;
}>();

const label = computed(() => {
  if (props.status === 'online') return 'в сети';
  if (!props.lastSeenAt) return 'не в сети';

  const time = new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(props.lastSeenAt));
  return `был(а) в сети ${time}`;
});
</script>

<template>
  <span class="presence-badge mono" :class="{ 'presence-badge-online': status === 'online' }">
    {{ label }}
  </span>
</template>

<style scoped>
.presence-badge {
  color: var(--muted);
}

.presence-badge-online {
  color: var(--accent);
  font-weight: 500;
}
</style>
