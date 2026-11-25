import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, desc, eq, inArray, isNull, lte, ne, or } from 'drizzle-orm';
import { VALIDATION, type MessageDto } from '@pigeon/shared';
import { ChatsService } from '../chats/chats.service';
import { DATABASE, type Database } from '../database/database.module';
import { chatParticipants, messages, type MessageRow } from '../database/schema';
import { toMessageDto } from './message.mapper';

@Injectable()
export class MessagesService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly chats: ChatsService,
  ) {}

  async save(chatId: string, senderId: string, body: string): Promise<MessageDto> {
    await this.assertParticipant(chatId, senderId);
    const [row] = await this.db
      .insert(messages)
      .values({ chatId, senderId, body: body.trim() })
      .returning();
    if (!row) throw new Error('Не удалось сохранить сообщение');
    return toMessageDto(row);
  }

  async list(chatId: string, userId: string): Promise<MessageDto[]> {
    await this.assertParticipant(chatId, userId);

    const recent = this.db
      .select()
      .from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(desc(messages.createdAt))
      .limit(VALIDATION.HISTORY_LIMIT)
      .as('recent');

    const rows = await this.db.select().from(recent).orderBy(asc(recent.createdAt));
    return rows.map(toMessageDto);
  }

  async markDelivered(messageId: string): Promise<MessageDto | undefined> {
    const [row] = await this.db
      .update(messages)
      .set({ deliveredAt: new Date() })
      .where(and(eq(messages.id, messageId), isNull(messages.deliveredAt)))
      .returning();
    return row ? toMessageDto(row) : undefined;
  }

  async markDeliveredForUser(userId: string): Promise<MessageDto[]> {
    const myChats = this.db
      .select({ chatId: chatParticipants.chatId })
      .from(chatParticipants)
      .where(eq(chatParticipants.userId, userId));

    const rows = await this.db
      .update(messages)
      .set({ deliveredAt: new Date() })
      .where(
        and(
          isNull(messages.deliveredAt),
          ne(messages.senderId, userId),
          inArray(messages.chatId, myChats),
        ),
      )
      .returning();
    return rows.map(toMessageDto);
  }

  async markRead(
    chatId: string,
    upToMessageId: string,
    userId: string,
  ): Promise<MessageDto[]> {
    await this.assertParticipant(chatId, userId);

    const [upTo] = await this.db
      .select()
      .from(messages)
      .where(and(eq(messages.id, upToMessageId), eq(messages.chatId, chatId)))
      .limit(1);
    if (!upTo) throw new NotFoundException('Сообщение не найдено');

    const rows = await this.db
      .update(messages)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(messages.chatId, chatId),
          ne(messages.senderId, userId),
          isNull(messages.readAt),
          or(lte(messages.createdAt, upTo.createdAt), eq(messages.id, upToMessageId)),
        ),
      )
      .returning();
    return rows.map(toMessageDto);
  }

  async getById(messageId: string): Promise<MessageRow | undefined> {
    const [row] = await this.db.select().from(messages).where(eq(messages.id, messageId)).limit(1);
    return row;
  }

  private async assertParticipant(chatId: string, userId: string): Promise<void> {
    if (!(await this.chats.isParticipant(chatId, userId))) {
      throw new ForbiddenException('Вы не участник этого чата');
    }
  }
}
