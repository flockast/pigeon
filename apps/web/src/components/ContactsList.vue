<script setup lang="ts">
import { toRef } from 'vue';
import { usersApi } from '../api/users';
import { useUserSearch } from '../composables/useUserSearch';
import PresenceBadge from './PresenceBadge.vue';

const props = defineProps<{
  query: string;
}>();

const emit = defineEmits<{
  select: [username: string];
}>();

const query = toRef(() => props.query);
const { results, pending, error } = useUserSearch(query, (prefix, signal) =>
  usersApi.search(prefix, signal),
);
</script>

<template>
  <section id="sidebar-panel-contacts" class="contacts-list" role="tabpanel" aria-label="Контакты">
    <p v-if="error" class="contacts-state contacts-state-error" role="alert">{{ error }}</p>
    <ul v-else-if="results.length > 0" class="contacts-items">
      <li v-for="user in results" :key="user.id">
        <button class="contact-item" type="button" @click="emit('select', user.username)">
          <span class="contact-avatar mono" aria-hidden="true">
            {{ user.username.charAt(0).toUpperCase() }}
          </span>
          <span class="contact-name">{{ user.username }}</span>
          <PresenceBadge :status="user.status" :last-seen-at="user.lastSeenAt" />
        </button>
      </li>
    </ul>
    <p v-else-if="pending" class="contacts-state">Загружаем контакты…</p>
    <p v-else class="contacts-state">Контактов пока нет</p>
  </section>
</template>

<style scoped>
.contacts-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.contacts-items {
  flex: 1;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.contact-item {
  display: grid;
  grid-template-columns: 28px 1fr auto;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: 52px;
  padding: var(--space-2) var(--space-4);
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
  text-align: left;
}

.contact-item:hover {
  background: var(--accent-soft);
}

.contact-avatar {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 12px;
}

.contact-name {
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contact-item :deep(.presence-badge) {
  font-size: 11px;
}

.contacts-state {
  margin: 0;
  padding: var(--space-5) var(--space-4);
  color: var(--muted);
  text-align: center;
}

.contacts-state-error {
  color: var(--danger);
}
</style>
