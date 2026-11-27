import type { ChatSummaryDto, CreatedChatDto } from '@pigeon/shared';
import { http } from '@shared/api/http';

export const chatsApi = {
  list: () => http.get<ChatSummaryDto[]>('/chats'),
  create: (username: string) => http.post<CreatedChatDto>('/chats', { username }),
};
