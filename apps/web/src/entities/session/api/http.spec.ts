import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from './authApi';
import { apiToken, ApiError } from '@shared/api/http';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('http client', () => {
  const originalRefresh = apiToken.refresh;

  beforeEach(() => {
    apiToken.current = null;
    apiToken.refresh = vi.fn(async () => true);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    apiToken.refresh = originalRefresh;
  });

  it('refresh при 401 не вызывает повторный refresh', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(401, { message: 'Нет cookie' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(authApi.refresh()).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(apiToken.refresh).not.toHaveBeenCalled();
  });

  it('auth-форма при 401 не вызывает refresh', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(401, { message: 'Неверный пароль' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(authApi.login({ username: 'alice', password: 'wrong' })).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(apiToken.refresh).not.toHaveBeenCalled();
  });

  it('401 на защищённом запросе обновляет токен и повторяет запрос один раз', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(401, { message: 'Токен истёк' }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 'u1', username: 'alice' }));
    vi.stubGlobal('fetch', fetchMock);

    const user = await authApi.me();

    expect(user).toEqual({ id: 'u1', username: 'alice' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(apiToken.refresh).toHaveBeenCalledTimes(1);
  });

  it('не зацикливается, если повторный запрос снова вернул 401', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(401, { message: 'Нет доступа' }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(authApi.me()).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(apiToken.refresh).toHaveBeenCalledTimes(1);
  });
});
