import { useRouter } from 'vue-router';
import { useChatsStore } from '@entities/chat';

/** Создать/открыть личный чат по username и перейти в него. */
export function useOpenWithUser(setError: (value: string) => void) {
  const chats = useChatsStore();
  const router = useRouter();

  async function openUser(username: string): Promise<boolean> {
    setError('');
    try {
      const chatId = await chats.openWithUser(username);
      await router.push(`/chat/${chatId}`);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось открыть чат');
      return false;
    }
  }

  return { openUser };
}
