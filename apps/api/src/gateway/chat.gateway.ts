import { HttpException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  Ack,
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import {
  SOCKET_EVENTS,
  type JwtPayload,
  type MessageDto,
  type SocketAck,
  type SocketErrorPayload,
} from '@pigeon/shared';
import type { Server, Socket } from 'socket.io';
import { ChatsService } from '../chats/chats.service';
import { MessagesService } from '../messages/messages.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PresenceService } from '../users/presence.service';
import { UsersService } from '../users/users.service';
import { ReadChatDto, SendMessageDto } from './dto/socket.dto';

type MessageAck = SocketAck<{ message: MessageDto }>;
type SimpleAck = { ok: true } | { ok: false; error: SocketErrorPayload };

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:5174',
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly chats: ChatsService,
    private readonly messages: MessagesService,
    private readonly users: UsersService,
    private readonly presence: PresenceService,
    private readonly notifications: NotificationsService,
  ) {}

  afterInit(server: Server): void {
    server.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth?.token;
        if (typeof token !== 'string' || token.length === 0) throw new Error('missing token');
        const payload = await this.jwt.verifyAsync<JwtPayload>(token, {
          secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        });
        socket.data.userId = payload.sub;
        socket.data.username = payload.username;
        next();
      } catch {
        next(new Error('Unauthorized'));
      }
    });
  }

  async handleConnection(client: Socket): Promise<void> {
    const userId = this.userIdOf(client);
    if (!userId) return;

    await client.join(`user:${userId}`);
    const chatIds = await this.chats.getChatIdsForUser(userId);
    for (const chatId of chatIds) await client.join(`chat:${chatId}`);

    const lastSeenAt = await this.users.getLastSeen(userId);
    const state = this.presence.setOnline(userId, lastSeenAt);

    for (const contactId of await this.presence.getContactIds(userId)) {
      this.server.to(`user:${contactId}`).emit(SOCKET_EVENTS.PRESENCE_UPDATE, {
        userId,
        status: 'online',
        lastSeenAt: state.lastSeenAt,
      });
    }

    for (const message of await this.messages.markDeliveredForUser(userId)) {
      if (!message.deliveredAt) continue;
      await this.emitToChat(SOCKET_EVENTS.MESSAGE_DELIVERED, message.chatId, {
        chatId: message.chatId,
        messageId: message.id,
        userId,
        at: message.deliveredAt,
      });
    }
  }

  async handleDisconnect(client: Socket): Promise<void> {
    const userId = this.userIdOf(client);
    if (!userId) return;

    const activeSockets = await this.server.in(`user:${userId}`).allSockets();
    if (activeSockets.size > 0) return;

    const at = new Date();
    const state = this.presence.setOffline(userId, at);
    await this.presence.persistLastSeen(userId, at);

    for (const contactId of await this.presence.getContactIds(userId)) {
      this.server.to(`user:${contactId}`).emit(SOCKET_EVENTS.PRESENCE_UPDATE, {
        userId,
        status: 'offline',
        lastSeenAt: state.lastSeenAt,
      });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.MESSAGE_SEND)
  async onMessageSend(
    @MessageBody() payload: SendMessageDto,
    @ConnectedSocket() client: Socket,
    @Ack() ack: (response: MessageAck) => void,
  ): Promise<void> {
    const userId = this.userIdOf(client);
    if (!userId) {
      ack({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Не авторизован' } });
      return;
    }

    try {
      let message = await this.messages.save(payload.chatId, userId, payload.body);
      const contacts = await this.presence.getContactIds(userId);
      const recipientOnline = contacts.some((id) => this.presence.get(id)?.status === 'online');

      if (recipientOnline) {
        const delivered = await this.messages.markDelivered(message.id);
        if (delivered) message = delivered;
      }

      await this.emitToChat(SOCKET_EVENTS.MESSAGE_NEW, message.chatId, { message });

      if (message.deliveredAt) {
        const recipient =
          (await this.chats.getParticipantIds(message.chatId)).find((id) => id !== userId) ?? '';
        await this.emitToChat(SOCKET_EVENTS.MESSAGE_DELIVERED, message.chatId, {
          chatId: message.chatId,
          messageId: message.id,
          userId: recipient,
          at: message.deliveredAt,
        });
      }

      ack({ ok: true, message });
      void this.pushToOfflineRecipient(
        message.chatId,
        message.id,
        message.body,
        userId,
        typeof client.data.username === 'string' ? client.data.username : '',
      ).catch((error: unknown) => {
        this.logger.warn(
          `Не удалось подготовить push: ${error instanceof Error ? error.message : String(error)}`,
        );
      });
    } catch (error) {
      ack({ ok: false, error: this.toSocketError(error) });
    }
  }

  @SubscribeMessage(SOCKET_EVENTS.CHAT_READ)
  async onChatRead(
    @MessageBody() payload: ReadChatDto,
    @ConnectedSocket() client: Socket,
    @Ack() ack: (response: SimpleAck) => void,
  ): Promise<void> {
    const userId = this.userIdOf(client);
    if (!userId) {
      ack({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Не авторизован' } });
      return;
    }

    try {
      const updated = await this.messages.markRead(payload.chatId, payload.upToMessageId, userId);
      if (updated.length > 0) {
        await this.emitToChat(SOCKET_EVENTS.MESSAGE_READ, payload.chatId, {
          chatId: payload.chatId,
          upToMessageId: payload.upToMessageId,
          userId,
          at: new Date().toISOString(),
        });
      }
      ack({ ok: true });
    } catch (error) {
      ack({ ok: false, error: this.toSocketError(error) });
    }
  }

  /**
   * Комната чата покрывает подключённых участников, а user-комнаты — те случаи,
   * когда чат создан уже после подключения собеседника.
   */
  private async emitToChat(event: string, chatId: string, payload: unknown): Promise<void> {
    this.server.to(`chat:${chatId}`).emit(event, payload);
    for (const userId of await this.chats.getParticipantIds(chatId)) {
      this.server.to(`user:${userId}`).emit(event, payload);
    }
  }

  /** Push нужен только получателю без активного сокета: онлайн-клиент уже получил message:new. */
  private async pushToOfflineRecipient(
    chatId: string,
    messageId: string,
    body: string,
    senderId: string,
    senderName: string,
  ): Promise<void> {
    const recipientId = (await this.chats.getParticipantIds(chatId)).find((id) => id !== senderId);
    if (!recipientId) return;

    const sockets = await this.server.in(`user:${recipientId}`).allSockets();
    if (sockets.size > 0) return;

    await this.notifications.notify(recipientId, {
      title: senderName || 'Pigeon',
      body: body.trim().slice(0, 140),
      icon: '/favicon.svg',
      data: { url: `/chat/${chatId}`, chatId, messageId },
    });
  }

  private userIdOf(client: Socket): string | undefined {
    const userId = client.data.userId;
    return typeof userId === 'string' ? userId : undefined;
  }

  private toSocketError(error: unknown): SocketErrorPayload {
    if (error instanceof HttpException) {
      const status = error.getStatus();
      const code: SocketErrorPayload['code'] =
        status === 403
          ? 'FORBIDDEN'
          : status === 404
            ? 'NOT_FOUND'
            : status === 400 || status === 422
              ? 'VALIDATION_ERROR'
              : 'VALIDATION_ERROR';

      const response = error.getResponse();
      let message = 'Ошибка запроса';
      if (typeof response === 'string') {
        message = response;
      } else if (response && typeof response === 'object' && 'message' in response) {
        const raw = (response as { message: unknown }).message;
        message = Array.isArray(raw) ? raw.join(', ') : String(raw);
      }
      return { code, message };
    }

    return { code: 'VALIDATION_ERROR', message: 'Внутренняя ошибка сервера' };
  }
}
