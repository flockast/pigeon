import { shallowRef } from 'vue';
import { io, type Socket } from 'socket.io-client';
import {
  SOCKET_EVENTS,
  type MessageDeliveredPayload,
  type MessageDto,
  type MessageReadPayload,
  type PresenceUpdatePayload,
  type ReadChatPayload,
  type SendMessagePayload,
  type SocketAck,
} from '@pigeon/shared';
import { useAuthStore } from '../stores/auth';
import { useChatsStore } from '../stores/chats';
import { useMessagesStore } from '../stores/messages';
import { usePresenceStore } from '../stores/presence';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:3000';

// `SimpleAck` не экспортируется из shared, поэтому объявляем локально тот же контракт.
type ReadAck = { ok: true } | { ok: false; error: { code: string; message: string } };
type SendAck = SocketAck<{ message: MessageDto }>;

let socket: Socket | null = null;
let connectedToken: string | null = null;
const connected = shallowRef(false);

export function useSocket() {
  function disconnect(): void {
    socket?.removeAllListeners();
    socket?.disconnect();
    socket = null;
    connectedToken = null;
    connected.value = false;
  }

  async function onConnected(): Promise<void> {
    const chats = useChatsStore();
    const messages = useMessagesStore();
    await chats.load();
    if (chats.activeChatId) await messages.load(chats.activeChatId);
  }

  function connect(token: string): void {
    if (socket && connectedToken === token) return;
    disconnect();
    connectedToken = token;

    const chats = useChatsStore();
    const messages = useMessagesStore();
    const presence = usePresenceStore();
    const auth = useAuthStore();

    socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      connected.value = true;
      void onConnected();
    });

    socket.on('connect_error', (error: Error) => {
      connected.value = false;
      if (error.message === 'Unauthorized') {
        void auth.restore().then((ok) => {
          if (ok && auth.accessToken) connect(auth.accessToken);
        });
      }
    });

    socket.on(SOCKET_EVENTS.MESSAGE_NEW, (payload: { message: MessageDto }) => {
      messages.upsert(payload.message);
      chats.applyNewMessage(payload.message);

      if (
        chats.activeChatId === payload.message.chatId &&
        payload.message.senderId !== auth.user?.id
      ) {
        void readChat(payload.message.chatId, payload.message.id);
      }
    });

    socket.on(
      SOCKET_EVENTS.MESSAGE_DELIVERED,
      (payload: MessageDeliveredPayload) => {
        messages.applyDelivered(payload);
      },
    );

    socket.on(SOCKET_EVENTS.MESSAGE_READ, (payload: MessageReadPayload) => {
      messages.applyRead(payload);
    });

    socket.on(SOCKET_EVENTS.PRESENCE_UPDATE, (payload: PresenceUpdatePayload) => {
      presence.set(payload.userId, payload.status, payload.lastSeenAt);
      chats.applyPresence(payload.userId, payload.status, payload.lastSeenAt);
    });
  }

  function emitWithAck<T>(event: string, payload: SendMessagePayload | ReadChatPayload): Promise<T> {
    return new Promise((resolve) => {
      if (!socket?.connected) {
        resolve({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Сокет не подключён' } } as T);
        return;
      }
      socket.emit(event, payload, (ack: T) => resolve(ack));
    });
  }

  function sendMessage(payload: SendMessagePayload): Promise<SendAck> {
    return emitWithAck<SendAck>(SOCKET_EVENTS.MESSAGE_SEND, payload);
  }

  function readChat(chatId: string, upToMessageId: string): Promise<ReadAck> {
    return emitWithAck<ReadAck>(SOCKET_EVENTS.CHAT_READ, { chatId, upToMessageId });
  }

  return { connected, connect, disconnect, sendMessage, readChat };
}
