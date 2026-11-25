import type { ChatSummaryDto } from '@pigeon/shared';

export type SidebarTab = 'chats' | 'contacts';

/** Локальный фильтр начатых переписок: по имени собеседника и тексту последнего сообщения. */
export function filterChats(chats: readonly ChatSummaryDto[], query: string): ChatSummaryDto[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...chats];

  return chats.filter(
    (chat) =>
      chat.participant.username.toLowerCase().includes(needle) ||
      (chat.lastMessage?.body.toLowerCase().includes(needle) ?? false),
  );
}
