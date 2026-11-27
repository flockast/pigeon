import { onBeforeUnmount } from 'vue';
import { useAuthStore } from '@entities/session';
import { useChatsStore } from '@entities/chat';
import { useMessagesStore } from '@entities/message';
import { usePresenceStore } from '@entities/presence';
import { useSocket } from '@entities/socket';

/**
 * Кросс-сущностные реакции на socket-события. Процесс живёт на уровне app,
 * поэтому фичи и страницы не зависят от порядка подписок.
 */
export function useSocketEvents(): void {
  const auth = useAuthStore();
  const chats = useChatsStore();
  const messages = useMessagesStore();
  const presence = usePresenceStore();
  const socket = useSocket();

  const unsubscribe = socket.subscribe({
    onConnect: () => {
      void (async () => {
        await chats.load();
        if (chats.activeChatId) await messages.load(chats.activeChatId);
      })();
    },
    onMessageNew: ({ message }) => {
      messages.upsert(message);
      chats.applyNewMessage(message, auth.user?.id ?? '');

      if (chats.activeChatId === message.chatId && message.senderId !== auth.user?.id) {
        void socket.readChat(message.chatId, message.id);
      }
    },
    onMessageDelivered: (payload) => {
      messages.applyDelivered(payload);
    },
    onMessageRead: (payload) => {
      messages.applyRead(payload, auth.user?.id ?? '');
    },
    onPresenceUpdate: (payload) => {
      presence.set(payload.userId, payload.status, payload.lastSeenAt);
      chats.applyPresence(payload.userId, payload.status, payload.lastSeenAt);
    },
  });

  onBeforeUnmount(unsubscribe);
}
