import { watch, type Ref } from 'vue';
import { useChatsStore } from '@entities/chat';
import { useMessagesStore } from '@entities/message';
import { useSocket } from '@entities/socket';

/**
 * Синхронизация активного чата с маршрутом: выбор, история и отметка прочитанного.
 */
export function useSyncActiveChat(chatId: Readonly<Ref<string | null>>): void {
  const chats = useChatsStore();
  const messages = useMessagesStore();
  const socket = useSocket();

  watch(
    chatId,
    async () => {
      const id = chatId.value;
      if (!id) {
        chats.setActive(null);
        return;
      }

      chats.setActive(id);
      await messages.load(id);
      const last = messages.listFor(id).at(-1);
      if (last) await socket.readChat(id, last.id);
    },
    { immediate: true },
  );
}
