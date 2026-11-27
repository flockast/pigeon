import { useRouter } from 'vue-router';

/** Навигация внутри чата без передачи роутера в виджеты. */
export function useSelectChat() {
  const router = useRouter();

  function selectChat(chatId: string): void {
    void router.push(`/chat/${chatId}`);
  }

  function backToChats(): void {
    void router.push('/chat');
  }

  return { selectChat, backToChats };
}
