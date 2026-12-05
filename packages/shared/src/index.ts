/** Общие типы и константы контрактов API и Socket.IO. */

export const SOCKET_EVENTS = {
  MESSAGE_SEND: 'message:send',
  MESSAGE_NEW: 'message:new',
  MESSAGE_DELIVERED: 'message:delivered',
  CHAT_READ: 'chat:read',
  MESSAGE_READ: 'message:read',
  PRESENCE_UPDATE: 'presence:update',
  ERROR: 'error',
} as const;

export const VALIDATION = {
  USERNAME_MIN: 3,
  USERNAME_MAX: 20,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 72,
  MESSAGE_MAX: 4000,
  HISTORY_LIMIT: 50,
  USER_SEARCH_LIMIT: 20,
} as const;

export type PresenceStatus = 'online' | 'offline';

export interface JwtPayload {
  sub: string;
  username: string;
}

export interface AuthenticatedUser {
  id: string;
  username: string;
}

export interface PublicUserDto {
  id: string;
  username: string;
  createdAt?: string;
  status?: PresenceStatus;
  lastSeenAt?: string;
}

export interface AuthResponseDto {
  user: PublicUserDto;
  accessToken: string;
}

export interface ChatSummaryDto {
  id: string;
  participant: PublicUserDto;
  lastMessage: Pick<MessageDto, 'id' | 'body' | 'createdAt' | 'senderId'> | null;
  unreadCount: number;
  updatedAt: string;
}

export interface CreatedChatDto {
  id: string;
  participant: PublicUserDto;
  createdAt: string;
}

export interface MessageDto {
  id: string;
  chatId: string;
  senderId: string;
  body: string;
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface SendMessagePayload {
  chatId: string;
  body: string;
}

export interface ReadChatPayload {
  chatId: string;
  upToMessageId: string;
}

export interface MessageNewPayload {
  message: MessageDto;
}

export interface MessageDeliveredPayload {
  chatId: string;
  messageId: string;
  userId: string;
  at: string;
}

export interface MessageReadPayload {
  chatId: string;
  upToMessageId: string;
  userId: string;
  at: string;
}

export interface PresenceUpdatePayload {
  userId: string;
  status: PresenceStatus;
  lastSeenAt: string;
}

export interface SocketErrorPayload {
  code: 'UNAUTHORIZED' | 'FORBIDDEN' | 'VALIDATION_ERROR' | 'NOT_FOUND';
  message: string;
}

export type SocketAck<T> =
  | ({ ok: true } & T)
  | { ok: false; error: SocketErrorPayload };

/** Web Push: публичный ключ VAPID и подписка браузера. */
export interface PushPublicKeyDto {
  publicKey: string;
}

export interface PushSubscriptionKeys {
  p256dh: string;
  auth: string;
}

export interface PushSubscribePayload {
  endpoint: string;
  keys: PushSubscriptionKeys;
}

export interface PushUnsubscribePayload {
  endpoint: string;
}
