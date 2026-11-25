import { createHash, randomBytes } from 'node:crypto';
import { ConflictException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { and, eq, gt, isNull } from 'drizzle-orm';
import type { AuthResponseDto, PublicUserDto } from '@pigeon/shared';
import { DATABASE, type Database } from '../database/database.module';
import { refreshTokens, users, type UserRow } from '../database/schema';
import type { LoginDto, RegisterDto } from './dto/auth.dto';
import { ttlToMs } from './auth.utils';

export interface IssuedTokens extends AuthResponseDto {
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<IssuedTokens> {
    const username = dto.username.trim().toLowerCase();
    const existing = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (existing.length > 0) throw new ConflictException('Имя пользователя занято');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const [user] = await this.db
      .insert(users)
      .values({ username, passwordHash })
      .returning();

    if (!user) throw new Error('Не удалось создать пользователя');
    return this.issueTokens(user);
  }

  async login(dto: LoginDto): Promise<IssuedTokens> {
    const username = dto.username.trim().toLowerCase();
    const [user] = await this.db.select().from(users).where(eq(users.username, username)).limit(1);

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Неверное имя пользователя или пароль');
    }

    return this.issueTokens(user);
  }

  async refresh(token: string): Promise<IssuedTokens> {
    const tokenHash = this.hashToken(token);
    const [record] = await this.db
      .select({ userId: refreshTokens.userId })
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.tokenHash, tokenHash),
          isNull(refreshTokens.revokedAt),
          gt(refreshTokens.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!record) throw new UnauthorizedException('Refresh-token невалиден или истёк');

    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, tokenHash));

    const [user] = await this.db.select().from(users).where(eq(users.id, record.userId)).limit(1);
    if (!user) throw new UnauthorizedException('Пользователь не найден');

    return this.issueTokens(user);
  }

  async logout(token: string | undefined): Promise<void> {
    if (!token) return;
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.tokenHash, this.hashToken(token)), isNull(refreshTokens.revokedAt)));
  }

  private async issueTokens(user: UserRow): Promise<IssuedTokens> {
    const accessTtl = this.config.get<string>('JWT_ACCESS_TTL') ?? '15m';
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, username: user.username },
      {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: Math.floor(ttlToMs(accessTtl) / 1000),
      },
    );

    const refreshToken = randomBytes(32).toString('hex');
    const refreshTtl = this.config.get<string>('JWT_REFRESH_TTL') ?? '7d';
    await this.db.insert(refreshTokens).values({
      userId: user.id,
      tokenHash: this.hashToken(refreshToken),
      expiresAt: new Date(Date.now() + ttlToMs(refreshTtl)),
    });

    return {
      user: this.toPublicUser(user),
      accessToken,
      refreshToken,
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private toPublicUser(user: UserRow): PublicUserDto {
    return {
      id: user.id,
      username: user.username,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
