import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, desc, eq, inArray, isNull, ne, sql } from 'drizzle-orm';
import type { ChatSummaryDto, CreatedChatDto } from '@pigeon/shared';
import { DATABASE, type Database } from '../database/database.module';
import {
  chatParticipants,
  chats,
  messages,
  users,
  type MessageRow,
} from '../database/schema';
import { UsersService } from '../users/users.service';
import { PresenceService } from '../users/presence.service';

@Injectable()
export class ChatsService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly users: UsersService,
    private readonly presence: PresenceService,
  ) {}

  async create(currentUserId: string, username: string): Promise<{ chat: CreatedChatDto; created: boolean }> {
    const target = await this.users.findByUsername(username);
    if (!target) throw new NotFoundException('Пользователь не найден');
    if (target.id === currentUserId) throw new BadRequestException('Нельзя создать чат с собой');

    const existingId = await this.findChatId(currentUserId, target.id);
    if (existingId) {
      return {
        chat: {
          id: existingId,
          participant: { id: target.id, username: target.username },
          createdAt: (await this.getChat(existingId)).createdAt.toISOString(),
        },
        created: false,
      };
    }

    const chatId = await this.db.transaction(async (tx) => {
      const [chat] = await tx.insert(chats).values({}).returning();
      if (!chat) throw new Error('Не удалось создать чат');
      await tx.insert(chatParticipants).values([
        { chatId: chat.id, userId: currentUserId },
        { chatId: chat.id, userId: target.id },
      ]);
      return chat.id;
    });

    const createdAt = (await this.getChat(chatId)).createdAt.toISOString();
    return {
      chat: {
        id: chatId,
        participant: { id: target.id, username: target.username },
        createdAt,
      },
      created: true,
    };
  }

  async listForUser(userId: string): Promise<ChatSummaryDto[]> {
    const memberships = await this.db
      .select({ chatId: chatParticipants.chatId })
      .from(chatParticipants)
      .where(eq(chatParticipants.userId, userId))
      .orderBy(desc(chatParticipants.joinedAt));

    if (memberships.length === 0) return [];
    const chatIds = memberships.map((row) => row.chatId);

    const [chatRows, participantRows, messageRows, unreadRows] = await Promise.all([
      this.db.select().from(chats).where(inArray(chats.id, chatIds)),
      this.db
        .select({
          chatId: chatParticipants.chatId,
          id: users.id,
          username: users.username,
          lastSeenAt: users.lastSeenAt,
        })
        .from(chatParticipants)
        .innerJoin(users, eq(users.id, chatParticipants.userId))
        .where(and(inArray(chatParticipants.chatId, chatIds), ne(chatParticipants.userId, userId))),
      this.db
        .select()
        .from(messages)
        .where(inArray(messages.chatId, chatIds))
        .orderBy(desc(messages.createdAt))
        .limit(Math.max(50, chatIds.length * 50)),
      this.db
        .select({ chatId: messages.chatId, count: sql<number>`count(*)::int` })
        .from(messages)
        .where(and(inArray(messages.chatId, chatIds), ne(messages.senderId, userId), isNull(messages.readAt)))
        .groupBy(messages.chatId),
    ]);

    const lastByChat = new Map<string, MessageRow>();
    for (const message of messageRows) {
      if (!lastByChat.has(message.chatId)) lastByChat.set(message.chatId, message);
    }
    const unreadByChat = new Map(unreadRows.map((row) => [row.chatId, row.count]));

    const result: ChatSummaryDto[] = [];
    for (const chat of chatRows) {
      const participant = participantRows.find((row) => row.chatId === chat.id);
      const last = lastByChat.get(chat.id);
      if (!participant) continue;

      const state = this.presence.get(participant.id);
      result.push({
        id: chat.id,
        participant: {
          id: participant.id,
          username: participant.username,
          status: state?.status ?? 'offline',
          lastSeenAt: state?.lastSeenAt ?? participant.lastSeenAt.toISOString(),
        },
        lastMessage: last
          ? {
              id: last.id,
              body: last.body,
              createdAt: last.createdAt.toISOString(),
              senderId: last.senderId,
            }
          : null,
        unreadCount: unreadByChat.get(chat.id) ?? 0,
        updatedAt: (last?.createdAt ?? chat.createdAt).toISOString(),
      });
    }

    return result.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getChatIdsForUser(userId: string): Promise<string[]> {
    const rows = await this.db
      .select({ chatId: chatParticipants.chatId })
      .from(chatParticipants)
      .where(eq(chatParticipants.userId, userId));
    return rows.map((row) => row.chatId);
  }

  async getParticipantIds(chatId: string): Promise<string[]> {
    const rows = await this.db
      .select({ userId: chatParticipants.userId })
      .from(chatParticipants)
      .where(eq(chatParticipants.chatId, chatId));
    return rows.map((row) => row.userId);
  }

  async isParticipant(chatId: string, userId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ chatId: chatParticipants.chatId })
      .from(chatParticipants)
      .where(and(eq(chatParticipants.chatId, chatId), eq(chatParticipants.userId, userId)))
      .limit(1);
    return Boolean(row);
  }

  private async findChatId(userA: string, userB: string): Promise<string | undefined> {
    const rows = await this.db
      .select({ chatId: chatParticipants.chatId })
      .from(chatParticipants)
      .where(inArray(chatParticipants.userId, [userA, userB]))
      .groupBy(chatParticipants.chatId)
      .having(eq(sql`count(*)`, 2))
      .limit(1);
    return rows[0]?.chatId;
  }

  private async getChat(chatId: string): Promise<{ createdAt: Date }> {
    const [chat] = await this.db
      .select({ createdAt: chats.createdAt })
      .from(chats)
      .where(eq(chats.id, chatId))
      .limit(1);
    if (!chat) throw new NotFoundException('Чат не найден');
    return chat;
  }
}
