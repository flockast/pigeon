import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import type { AuthResponseDto } from '@pigeon/shared';
import { apiToken } from '@shared/api/http';
import { authApi } from '../api/authApi';
import { useAuthStore } from './authStore';

vi.mock('../api/authApi', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
    me: vi.fn(),
  },
}));

const session: AuthResponseDto = {
  accessToken: 'access-token',
  user: { id: 'user-1', username: 'alice' },
};

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    apiToken.current = null;
  });

  it('restore() кладёт access-token в память', async () => {
    vi.mocked(authApi.refresh).mockResolvedValue(session);
    const auth = useAuthStore();

    const ok = await auth.restore();

    expect(ok).toBe(true);
    expect(auth.accessToken).toBe('access-token');
    expect(auth.isAuthenticated).toBe(true);
    expect(apiToken.current).toBe('access-token');
  });

  it('logout() очищает состояние', async () => {
    vi.mocked(authApi.refresh).mockResolvedValue(session);
    vi.mocked(authApi.logout).mockResolvedValue();
    const auth = useAuthStore();
    await auth.restore();

    await auth.logout();

    expect(auth.isAuthenticated).toBe(false);
    expect(apiToken.current).toBeNull();
    expect(authApi.logout).toHaveBeenCalledTimes(1);
  });

  it('restore() при ошибке refresh оставляет пользователя неавторизованным', async () => {
    vi.mocked(authApi.refresh).mockRejectedValue(new Error('refresh истёк'));
    const auth = useAuthStore();

    expect(await auth.restore()).toBe(false);
    expect(auth.isAuthenticated).toBe(false);
  });

  it('параллельные restore() выполняют один запрос refresh', async () => {
    let resolveRefresh!: (value: AuthResponseDto) => void;
    vi.mocked(authApi.refresh).mockReturnValue(
      new Promise<AuthResponseDto>((resolve) => {
        resolveRefresh = resolve;
      }),
    );
    const auth = useAuthStore();

    const first = auth.restore();
    const second = auth.restore();
    resolveRefresh(session);

    expect(await Promise.all([first, second])).toEqual([true, true]);
    expect(authApi.refresh).toHaveBeenCalledTimes(1);
  });
});
