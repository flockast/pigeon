<script setup lang="ts">
import { shallowRef } from 'vue';
import { ConfirmDialog } from '@shared/ui';
import { useLogout } from '../model/useLogout';

const open = shallowRef(false);
const { logout } = useLogout();

async function confirm(): Promise<void> {
  open.value = false;
  await logout();
}
</script>

<template>
  <button
    class="button button-quiet sidebar-logout"
    type="button"
    aria-label="Выйти"
    title="Выйти"
    @click="open = true"
  >
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l4 4-4 4M14 12H3"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </button>
  <ConfirmDialog
    :open="open"
    title="Выйти из Pigeon?"
    message="Вы уверены, что хотите выйти?"
    confirm-label="Выйти"
    cancel-label="Отмена"
    @confirm="confirm"
    @cancel="open = false"
  />
</template>

<style scoped>
.sidebar-logout {
  width: 44px;
  min-width: 44px;
  min-height: 44px;
  padding: 0;
}
</style>
