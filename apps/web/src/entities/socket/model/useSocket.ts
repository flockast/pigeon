import { shallowRef } from 'vue';
import { io, type Socket } from 'socket.io-client';
import {
  SOCKET_EVENTS,
  type MessageDeliveredPayload,
  type MessageDto,
  type MessageNewPayload,
  type MessageReadPayload,
  type PresenceUpdatePayload,
  type ReadChatPayload,
  type SendMessagePayload,
  type SocketAck,
} from '@pigeon/shared';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:3000';

// `SimpleAck` не экспортируется из shared, поэтому объявляем локально тот же контракт.
type ReadAck = { ok: true } | { ok: false; error: { code: string; message: string } };
type SendAck = SocketAck<{ message: MessageDto }>;

/** Транспорт не знает про стоуры: реакции на события живут в processes. */
export interface SocketHandlers {
  onConnect?: () => void;
  onConnectError?: (error: Error) => void;
  onMessageNew?: (payload: MessageNewPayload) => void;
  onMessageDelivered?: (payload: MessageDeliveredPayload) => void;
  onMessageRead?: (payload: MessageReadPayload) => void;
  onPresenceUpdate?: (payload: PresenceUpdatePayload) => void;
}

export type SocketUnsubscribe = () => void;

let socket: Socket | null = null;
let connectedToken: string | null = null;
const connected = shallowRef(false);
const subscribers = new Set<SocketHandlers>();

function attach(handlers: SocketHandlers, target: Socket): void {
  if (handlers.onConnect) target.on('connect', handlers.onConnect);
  if (handlers.onConnectError) target.on('connect_error', handlers.onConnectError);
  if (handlers.onMessageNew) target.on(SOCKET_EVENTS.MESSAGE_NEW, handlers.onMessageNew);
  if (handlers.onMessageDelivered) {
    target.on(SOCKET_EVENTS.MESSAGE_DELIVERED, handlers.onMessageDelivered);
  }
  if (handlers.onMessageRead) target.on(SOCKET_EVENTS.MESSAGE_READ, handlers.onMessageRead);
  if (handlers.onPresenceUpdate) {
    target.on(SOCKET_EVENTS.PRESENCE_UPDATE, handlers.onPresenceUpdate);
  }
}

function detach(handlers: SocketHandlers, target: Socket): void {
  if (handlers.onConnect) target.off('connect', handlers.onConnect);
  if (handlers.onConnectError) target.off('connect_error', handlers.onConnectError);
  if (handlers.onMessageNew) target.off(SOCKET_EVENTS.MESSAGE_NEW, handlers.onMessageNew);
  if (handlers.onMessageDelivered) {
    target.off(SOCKET_EVENTS.MESSAGE_DELIVERED, handlers.onMessageDelivered);
  }
  if (handlers.onMessageRead) target.off(SOCKET_EVENTS.MESSAGE_READ, handlers.onMessageRead);
  if (handlers.onPresenceUpdate) {
    target.off(SOCKET_EVENTS.PRESENCE_UPDATE, handlers.onPresenceUpdate);
  }
}

export function useSocket() {
  function disconnect(): void {
    socket?.removeAllListeners();
    socket?.disconnect();
    socket = null;
    connectedToken = null;
    connected.value = false;
  }

  function connect(token: string): void {
    if (socket && connectedToken === token) return;
    disconnect();
    connectedToken = token;

    const instance = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    socket = instance;

    instance.on('connect', () => {
      connected.value = true;
    });
    instance.on('connect_error', () => {
      connected.value = false;
    });
    for (const handlers of subscribers) attach(handlers, instance);
  }

  function subscribe(handlers: SocketHandlers): SocketUnsubscribe {
    subscribers.add(handlers);
    if (socket) attach(handlers, socket);

    return () => {
      subscribers.delete(handlers);
      if (socket) detach(handlers, socket);
    };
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

  return { connected, connect, disconnect, subscribe, sendMessage, readChat };
}
