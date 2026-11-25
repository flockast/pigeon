const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

/** Мост между fetch-клиентом и Pinia-store, чтобы не создавать циклический импорт. */
export const apiToken = {
  current: null as string | null,
  refresh: async (): Promise<boolean> => false,
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly payload?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ErrorBody {
  message?: string | string[];
  error?: string;
}

export interface RequestOptions {
  /** Не пытаться обновить access-token при 401 — нужно для самого /auth/refresh и auth-формы. */
  refreshOn401?: boolean;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  options: RequestOptions = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (apiToken.current) headers.set('Authorization', `Bearer ${apiToken.current}`);
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_URL}/api${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && options.refreshOn401 !== false && (await apiToken.refresh())) {
    return request<T>(path, init, { refreshOn401: false });
  }

  if (!response.ok) {
    let body: ErrorBody = {};
    try {
      body = (await response.json()) as ErrorBody;
    } catch {
      body = { message: response.statusText };
    }
    const message = Array.isArray(body.message)
      ? body.message.join(', ')
      : (body.message ?? `Ошибка запроса (${response.status})`);
    throw new ApiError(response.status, message, body);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const http = {
  get: <T>(path: string, init?: RequestInit, options?: RequestOptions) =>
    request<T>(path, init ?? {}, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(
      path,
      {
        method: 'POST',
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      options,
    ),
};
