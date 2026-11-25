import { Inject, Injectable } from '@nestjs/common';
import { and, eq, like, ne } from 'drizzle-orm';
import { VALIDATION, type PublicUserDto } from '@pigeon/shared';
import { DATABASE, type Database } from '../database/database.module';
import { users } from '../database/schema';
import { PresenceService } from './presence.service';

@Injectable()
export class UsersService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly presence: PresenceService,
  ) {}

  async search(prefix: string, currentUserId: string): Promise<PublicUserDto[]> {
    const normalized = prefix.trim().toLowerCase().replace(/[\\%_]/g, '\\$&');
    const rows = await this.db
      .select({
        id: users.id,
        username: users.username,
        createdAt: users.createdAt,
        lastSeenAt: users.lastSeenAt,
      })
      .from(users)
      .where(and(ne(users.id, currentUserId), like(users.username, `${normalized}%`)))
      .limit(VALIDATION.USER_SEARCH_LIMIT);

    return rows.map((row) => {
      const state = this.presence.get(row.id);
      return {
        id: row.id,
        username: row.username,
        createdAt: row.createdAt.toISOString(),
        status: state?.status ?? 'offline',
        lastSeenAt: state?.lastSeenAt ?? row.lastSeenAt.toISOString(),
      };
    });
  }

  async findByUsername(username: string): Promise<{ id: string; username: string } | undefined> {
    const [row] = await this.db
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(eq(users.username, username.trim().toLowerCase()))
      .limit(1);
    return row;
  }

  async getLastSeen(userId: string): Promise<string> {
    return this.presence.getLastSeen(userId);
  }
}
