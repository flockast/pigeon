import type { MessageDto } from '@pigeon/shared';
import { http } from '@shared/api/http';

export const messagesApi = {
  list: (chatId: string) => http.get<MessageDto[]>(`/chats/${chatId}/messages`),
};
