import { onBeforeUnmount } from 'vue';
import { useAuthStore } from '@entities/session';
import { useChatsStore } from '@entities/chat';
import { useNotificationStore } from '@entities/notification';
import { useSocket } from '@entities/socket';
import {
  safeChatUrl,
  showBrowserNotification,
  useNotificationSettings,
} from '@features/notifications';

/** Выбирает один канал для входящего сообщения и не уведомляет про открытый чат. */
export function useNotifications(): void {
  const auth = useAuthStore();
  const chats = useChatsStore();
  const notifications = useNotificationStore();
  const socket = useSocket();
  const settings = useNotificationSettings();
  // message:new приходит и в комнату чата, и в user-комнату — систему не дублируем.
  const seen = new Set<string>();

  const unsubscribe = socket.subscribe({
    onMessageNew: ({ message }) => {
      if (message.senderId === auth.user?.id || chats.activeChatId === message.chatId) return;
      if (seen.has(message.id)) return;
      seen.add(message.id);
      if (seen.size > 100) {
        const oldest = seen.values().next().value;
        if (oldest) seen.delete(oldest);
      }

      const senderName =
        chats.items.find((chat) => chat.id === message.chatId)?.participant.username ?? 'Pigeon';
      const body = message.body.trim().slice(0, 140);

      // Скрытая вкладка получает системное уведомление вместо toast, чтобы не дублировать канал.
      if (document.hidden) {
        if (settings.enabled.value) {
          showBrowserNotification(senderName, body, safeChatUrl(`/chat/${message.chatId}`));
        }
        return;
      }

      notifications.push(message, senderName);
    },
  });

  onBeforeUnmount(unsubscribe);
}
