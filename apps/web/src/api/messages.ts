import type { MessageDto } from '@pigeon/shared';
import { http } from './client';

export const messagesApi = {
  list: (chatId: string) => http.get<MessageDto[]>(`/chats/${chatId}/messages`),
};
