<script setup lang="ts">
import { watch } from 'vue';
import { RouterView } from 'vue-router';
import { useAuthStore } from '@entities/session';
import { useNotificationStore } from '@entities/notification';
import { ToastStack, useNotificationSettings } from '@features/notifications';
import { useSocketSession } from '@processes/session';
import { useSocketEvents } from '@processes/messaging';
import { useNotifications } from '@processes/notifications';
import { router } from './router';

useSocketSession();
useSocketEvents();
useNotifications();

const notifications = useNotificationStore();
const auth = useAuthStore();
const { disable: disableNotifications } = useNotificationSettings();

// Подписка Web Push привязана к аккаунту: при выходе её нужно снять.
watch(
  () => auth.isAuthenticated,
  (authenticated) => {
    if (!authenticated) void disableNotifications();
  },
);

function openChat(chatId: string): void {
  notifications.dismissChat(chatId);
  void router.push(`/chat/${chatId}`);
}
</script>

<template>
  <RouterView />
  <ToastStack :items="notifications.items" @open="openChat" @dismiss="notifications.dismiss" />
</template>
