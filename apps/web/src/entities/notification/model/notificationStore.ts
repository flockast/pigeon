import { computed, shallowRef } from 'vue';
import { defineStore } from 'pinia';
import type { MessageDto } from '@pigeon/shared';
import type { NotificationToast } from './types';

const MAX_TOASTS = 3;
const MAX_SEEN = 100;

/** Только временные уведомления: история сообщений остаётся в messages store. */
export const useNotificationStore = defineStore('notifications', () => {
  const items = shallowRef<NotificationToast[]>([]);
  const seen = new Set<string>();
  const count = computed(() => items.value.length);

  function push(message: MessageDto, senderName: string): void {
    if (seen.has(message.id)) return;
    seen.add(message.id);
    if (seen.size > MAX_SEEN) {
      const oldest = seen.values().next().value;
      if (oldest) seen.delete(oldest);
    }

    items.value = [
      {
        id: message.id,
        chatId: message.chatId,
        senderName,
        body: message.body.trim().slice(0, 140),
        createdAt: message.createdAt,
      },
      ...items.value,
    ].slice(0, MAX_TOASTS);
  }

  function dismiss(id: string): void {
    items.value = items.value.filter((item) => item.id !== id);
  }

  function dismissChat(chatId: string): void {
    items.value = items.value.filter((item) => item.chatId !== chatId);
  }

  function clear(): void {
    items.value = [];
  }

  return { items, count, push, dismiss, dismissChat, clear };
});
