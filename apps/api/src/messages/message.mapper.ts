import type { MessageDto } from '@pigeon/shared';
import type { MessageRow } from '../database/schema';

export function toMessageDto(row: MessageRow): MessageDto {
  return {
    id: row.id,
    chatId: row.chatId,
    senderId: row.senderId,
    body: row.body,
    deliveredAt: row.deliveredAt ? row.deliveredAt.toISOString() : null,
    readAt: row.readAt ? row.readAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}
