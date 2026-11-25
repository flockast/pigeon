import { computed, shallowRef } from 'vue';
import { defineStore } from 'pinia';
import type { ChatSummaryDto, MessageDto, PresenceStatus } from '@pigeon/shared';
import { chatsApi } from '../api/chats';
import { useAuthStore } from './auth';

export const useChatsStore = defineStore('chats', () => {
  const items = shallowRef<ChatSummaryDto[]>([]);
  const activeChatId = shallowRef<string | null>(null);
  const loading = shallowRef(false);
  const activeChat = computed(() => items.value.find((chat) => chat.id === activeChatId.value) ?? null);

  async function load(): Promise<void> {
    loading.value = true;
    try {
      items.value = await chatsApi.list();
    } finally {
      loading.value = false;
    }
  }

  async function openWithUser(username: string): Promise<string> {
    const chat = await chatsApi.create(username);
    await load();
    setActive(chat.id);
    return chat.id;
  }

  function setActive(chatId: string): void {
    activeChatId.value = chatId;
    items.value = items.value.map((chat) =>
      chat.id === chatId ? { ...chat, unreadCount: 0 } : chat,
    );
  }

  function applyNewMessage(message: MessageDto): void {
    const auth = useAuthStore();
    const isOwn = message.senderId === auth.user?.id;
    const next = [...items.value];
    const index = next.findIndex((chat) => chat.id === message.chatId);

    if (index >= 0) {
      const chat = next[index];
      if (!chat) return;
      next[index] = {
        ...chat,
        lastMessage: {
          id: message.id,
          body: message.body,
          createdAt: message.createdAt,
          senderId: message.senderId,
        },
        unreadCount:
          isOwn || activeChatId.value === message.chatId ? chat.unreadCount : chat.unreadCount + 1,
        updatedAt: message.createdAt,
      };
    }

    next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    items.value = next;
  }

  function applyPresence(userId: string, status: PresenceStatus, lastSeenAt: string): void {
    items.value = items.value.map((chat) =>
      chat.participant.id === userId
        ? { ...chat, participant: { ...chat.participant, status, lastSeenAt } }
        : chat,
    );
  }

  return {
    items,
    activeChatId,
    activeChat,
    loading,
    load,
    openWithUser,
    setActive,
    applyNewMessage,
    applyPresence,
  };
});
