import type { Ref } from 'vue';
import { useAuthStore } from '@entities/session';
import { useChatsStore } from '@entities/chat';
import { useMessagesStore } from '@entities/message';
import { useSocket } from '@entities/socket';

/**
 * Отправка сообщения: оптимистичная запись, ack, дедупликация и возврат черновика при ошибке.
 */
export function useSendMessage(
  draft: Ref<string>,
  chatId: Readonly<Ref<string | null>>,
  setError: (value: string) => void,
) {
  const auth = useAuthStore();
  const chats = useChatsStore();
  const messages = useMessagesStore();
  const socket = useSocket();

  async function send(): Promise<void> {
    const body = draft.value.trim();
    const activeChatId = chatId.value;
    if (!body || !activeChatId) return;

    draft.value = '';
    setError('');
    const currentUserId = auth.user?.id ?? '';
    const tempId = messages.addPending(activeChatId, body, currentUserId);
    const ack = await socket.sendMessage({ chatId: activeChatId, body });

    if (ack.ok) {
      messages.confirm(tempId, ack.message);
      chats.applyNewMessage(ack.message, currentUserId);
      return;
    }

    const failedDraft = messages.fail(tempId);
    if (failedDraft) draft.value = failedDraft;
    setError(ack.error.message);
  }

  return { send };
}
