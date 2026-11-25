<script setup lang="ts">
import type { SidebarTab } from '../utils/sidebar';

const model = defineModel<SidebarTab>({ required: true });

const tabs: { id: SidebarTab; label: string }[] = [
  { id: 'chats', label: 'Чаты' },
  { id: 'contacts', label: 'Контакты' },
];
</script>

<template>
  <div class="sidebar-tabs" role="tablist" aria-label="Разделы сайдбара">
    <button
      v-for="tab in tabs"
      :key="tab.id"
      class="sidebar-tab"
      :class="{ 'sidebar-tab-active': model === tab.id }"
      type="button"
      role="tab"
      :aria-selected="model === tab.id"
      :aria-controls="`sidebar-panel-${tab.id}`"
      @click="model = tab.id"
    >
      {{ tab.label }}
    </button>
  </div>
</template>

<style scoped>
.sidebar-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-bottom: 1px solid var(--line);
}

.sidebar-tab {
  min-height: 42px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--muted);
  font-weight: 600;
}

.sidebar-tab:hover {
  color: var(--ink);
}

.sidebar-tab-active {
  border-bottom-color: var(--accent);
  color: var(--ink);
}
</style>
