import { shallowRef } from 'vue';
import { defineStore } from 'pinia';
import type {
  MessageDeliveredPayload,
  MessageDto,
  MessageReadPayload,
} from '@pigeon/shared';
import { messagesApi } from '../api/messages';
import { useAuthStore } from './auth';

export interface UiMessage extends MessageDto {
  pending?: boolean;
  failed?: boolean;
  tempId?: string;
}

function createTempId(): string {
  return `temp:${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function dedupe(messages: UiMessage[]): UiMessage[] {
  const seen = new Set<string>();
  return messages.filter((message) => {
    if (seen.has(message.id)) return false;
    seen.add(message.id);
    return true;
  });
}

export const useMessagesStore = defineStore('messages', () => {
  const byChat = shallowRef<Record<string, UiMessage[]>>({});

  function listFor(chatId: string | null): UiMessage[] {
    if (!chatId) return [];
    return byChat.value[chatId] ?? [];
  }

  async function load(chatId: string): Promise<void> {
    const rows = await messagesApi.list(chatId);
    byChat.value = { ...byChat.value, [chatId]: dedupe(rows) };
  }

  function addPending(chatId: string, body: string): string {
    const auth = useAuthStore();
    const tempId = createTempId();
    const message: UiMessage = {
      id: tempId,
      tempId,
      chatId,
      senderId: auth.user?.id ?? '',
      body,
      deliveredAt: null,
      readAt: null,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    byChat.value = {
      ...byChat.value,
      [chatId]: [...(byChat.value[chatId] ?? []), message],
    };
    return tempId;
  }

  function confirm(tempId: string, message: MessageDto): void {
    const current = byChat.value[message.chatId] ?? [];
    const replaced = current.map((item) => (item.tempId === tempId ? message : item));
    byChat.value = {
      ...byChat.value,
      [message.chatId]: dedupe(replaced),
    };
  }

  function fail(tempId: string): string | undefined {
    let draft: string | undefined;
    const next: Record<string, UiMessage[]> = {};

    for (const [chatId, messages] of Object.entries(byChat.value)) {
      next[chatId] = messages.map((message) => {
        if (message.tempId !== tempId) return message;
        draft = message.body;
        return { ...message, pending: false, failed: true };
      });
    }

    byChat.value = next;
    return draft;
  }

  function upsert(message: MessageDto): void {
    const current = byChat.value[message.chatId] ?? [];
    if (current.some((item) => item.id === message.id)) {
      byChat.value = {
        ...byChat.value,
        [message.chatId]: current.map((item) => (item.id === message.id ? message : item)),
      };
      return;
    }
    byChat.value = {
      ...byChat.value,
      [message.chatId]: dedupe([...current, message]).sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      ),
    };
  }

  function applyDelivered(payload: MessageDeliveredPayload): void {
    byChat.value = {
      ...byChat.value,
      [payload.chatId]: (byChat.value[payload.chatId] ?? []).map((message) =>
        message.id === payload.messageId && !message.deliveredAt
          ? { ...message, deliveredAt: payload.at }
          : message,
      ),
    };
  }

  function applyRead(payload: MessageReadPayload): void {
    const auth = useAuthStore();
    const messages = byChat.value[payload.chatId] ?? [];
    const upTo = messages.find((message) => message.id === payload.upToMessageId);
    if (!upTo) return;

    byChat.value = {
      ...byChat.value,
      [payload.chatId]: messages.map((message) =>
        message.senderId === auth.user?.id &&
        !message.readAt &&
        message.createdAt <= upTo.createdAt
          ? { ...message, readAt: payload.at }
          : message,
      ),
    };
  }

  return {
    byChat,
    listFor,
    load,
    addPending,
    confirm,
    fail,
    upsert,
    applyDelivered,
    applyRead,
  };
});
