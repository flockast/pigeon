<script setup lang="ts">
import { shallowRef, watch } from 'vue';
import type { PublicUserDto } from '@pigeon/shared';
import { usersApi } from '../api/users';

const emit = defineEmits<{
  select: [username: string];
}>();

const query = shallowRef('');
const results = shallowRef<PublicUserDto[]>([]);
const pending = shallowRef(false);
const error = shallowRef('');

watch(
  query,
  async (value, _previous, onCleanup) => {
    const controller = new AbortController();
    let current = true;
    onCleanup(() => {
      current = false;
      controller.abort();
    });

    pending.value = true;
    error.value = '';
    try {
      const found = await usersApi.search(value.trim(), controller.signal);
      if (current) results.value = found;
    } catch (cause) {
      if (current) error.value = cause instanceof Error ? cause.message : 'Поиск недоступен';
    } finally {
      if (current) pending.value = false;
    }
  },
  { immediate: true },
);
</script>

<template>
  <section class="user-search">
    <label class="field">
      <span class="field-label">Найти собеседника</span>
      <input v-model="query" class="field-input" type="search" placeholder="username" />
    </label>

    <p v-if="error" class="user-search-error" role="alert">{{ error }}</p>

    <ul v-if="results.length > 0" class="user-search-results">
      <li v-for="user in results" :key="user.id">
        <button class="user-search-item" type="button" @click="emit('select', user.username)">
          <span class="user-search-name">{{ user.username }}</span>
          <span class="mono">{{ user.status === 'online' ? 'в сети' : 'не в сети' }}</span>
        </button>
      </li>
    </ul>
    <p v-else-if="!pending" class="user-search-empty">Никого не нашли</p>
  </section>
</template>

<style scoped>
.user-search {
  padding: var(--space-4);
  border-bottom: 1px solid var(--line);
}

.user-search-error {
  margin: var(--space-2) 0 0;
  color: var(--danger);
  font-size: 12px;
}

.user-search-results {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: var(--space-3) 0 0;
  padding: 0;
  list-style: none;
}

.user-search-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 36px;
  padding: var(--space-1) var(--space-2);
  border: 0;
  border-radius: 6px;
  background: transparent;
  text-align: left;
}

.user-search-item:hover {
  background: var(--accent-soft);
}

.user-search-name {
  font-weight: 600;
}

.user-search-empty {
  margin: var(--space-3) 0 0;
  color: var(--muted);
  font-size: 13px;
}
</style>
