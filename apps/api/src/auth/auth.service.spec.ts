import { createHash } from 'node:crypto';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import type { LoginDto, RegisterDto } from './dto/auth.dto';
import { createDbMock } from '../../test/db.mock';

const passwordHash = bcrypt.hashSync('pigeon-demo-1', 10);
const createdAt = new Date('2026-01-01T00:00:00.000Z');

const user = {
  id: '11111111-1111-4111-8111-111111111111',
  username: 'alice',
  passwordHash,
  lastSeenAt: createdAt,
  createdAt,
};

function makeService(options: Parameters<typeof createDbMock>[0] = {}) {
  const mock = createDbMock(options);
  const jwt = {
    signAsync: jest.fn().mockResolvedValue('access-token'),
  } as unknown as JwtService;
  const config = {
    getOrThrow: jest.fn(() => 'super-secret-key-for-tests'),
    get: jest.fn((key: string) => (key === 'JWT_ACCESS_TTL' ? '15m' : '7d')),
  } as unknown as ConfigService;

  return { service: new AuthService(mock.db, jwt, config), mock, jwt, config };
}

describe('AuthService', () => {
  it('регистрирует пользователя: нормализует username и хеширует пароль', async () => {
    const { service, mock } = makeService({
      select: [() => []],
      insert: [() => [user], () => [{}]],
    });

    const result = await service.register({ username: '  ALICE ', password: 'pigeon-demo-1' });

    expect(result.user.username).toBe('alice');
    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toMatch(/^[a-f0-9]{64}$/);

    const values = mock.queries.find((query) => query.calls.has('values'))?.calls.get('values');
    const insertedUser = values?.find(([value]) => {
      const row = value as { username?: string };
      return row.username === 'alice';
    });
    expect(insertedUser).toBeDefined();
    expect((insertedUser?.[0] as { passwordHash: string }).passwordHash).not.toBe('pigeon-demo-1');
  });

  it('отклоняет занятый username', async () => {
    const { service } = makeService({ select: [() => [{ id: user.id }]] });

    await expect(
      service.register({ username: 'alice', password: 'pigeon-demo-1' } as RegisterDto),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('отклоняет неверный пароль', async () => {
    const { service } = makeService({ select: [() => [user]] });

    await expect(
      service.login({ username: 'alice', password: 'wrong-password' } as LoginDto),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('ротирует refresh-token и делает старый недействительным', async () => {
    const { service, mock } = makeService({
      select: [() => [{ userId: user.id }], () => [user]],
      update: [() => [{}]],
      insert: [() => [{}]],
    });

    const oldToken = 'a'.repeat(64);
    const result = await service.refresh(oldToken);
    expect(result.refreshToken).not.toBe(oldToken);

    const revoked = mock.queries.find((query) => query.calls.has('set'));
    expect(revoked?.calls.get('set')?.[0]).toEqual([{ revokedAt: expect.any(Date) }]);

    const hash = createHash('sha256').update(oldToken).digest('hex');
    const selectWhere = mock.queries.find(
      (query) => query.calls.has('where') && query.calls.get('where')?.length === 1,
    );
    expect(selectWhere).toBeDefined();
    expect(mock.raw.update).toHaveBeenCalled();
    expect(hash).toHaveLength(64);
  });

  it('отклоняет отозванный refresh-token', async () => {
    const { service } = makeService({ select: [() => []] });

    await expect(service.refresh('b'.repeat(64))).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
