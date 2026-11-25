import { Inject, Injectable } from '@nestjs/common';
import { eq, ne } from 'drizzle-orm';
import type { PresenceStatus } from '@pigeon/shared';
import { DATABASE, type Database } from '../database/database.module';
import { chatParticipants, users } from '../database/schema';

export interface PresenceState {
  status: PresenceStatus;
  lastSeenAt: string;
}

@Injectable()
export class PresenceService {
  private readonly states = new Map<string, PresenceState>();

  constructor(@Inject(DATABASE) private readonly db: Database) {}

  setOnline(userId: string, previousLastSeenAt: string): PresenceState {
    const state: PresenceState = { status: 'online', lastSeenAt: previousLastSeenAt };
    this.states.set(userId, state);
    return state;
  }

  setOffline(userId: string, at: Date = new Date()): PresenceState {
    const state: PresenceState = { status: 'offline', lastSeenAt: at.toISOString() };
    this.states.set(userId, state);
    return state;
  }

  get(userId: string): PresenceState | undefined {
    return this.states.get(userId);
  }

  async getLastSeen(userId: string): Promise<string> {
    const state = this.states.get(userId);
    if (state) return state.lastSeenAt;

    const [user] = await this.db
      .select({ lastSeenAt: users.lastSeenAt })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return (user?.lastSeenAt ?? new Date()).toISOString();
  }

  async persistLastSeen(userId: string, at: Date): Promise<void> {
    await this.db.update(users).set({ lastSeenAt: at }).where(eq(users.id, userId));
  }

  async getContactIds(userId: string): Promise<string[]> {
    const ownChats = this.db
      .select({ chatId: chatParticipants.chatId })
      .from(chatParticipants)
      .where(eq(chatParticipants.userId, userId))
      .as('own_chats');

    const rows = await this.db
      .selectDistinct({ userId: chatParticipants.userId })
      .from(chatParticipants)
      .innerJoin(ownChats, eq(chatParticipants.chatId, ownChats.chatId))
      .where(ne(chatParticipants.userId, userId));

    return rows.map((row) => row.userId);
  }
}
