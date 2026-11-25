import type { AuthResponseDto, PublicUserDto } from '@pigeon/shared';
import { http } from './client';

export interface Credentials {
  username: string;
  password: string;
}

// Auth-формы и сам refresh не должны попадать в auto-refresh при 401,
// иначе неудачный refresh рекурсивно вызывает сам себя.
const noRefresh = { refreshOn401: false } as const;

export const authApi = {
  register: (body: Credentials) => http.post<AuthResponseDto>('/auth/register', body, noRefresh),
  login: (body: Credentials) => http.post<AuthResponseDto>('/auth/login', body, noRefresh),
  refresh: () => http.post<AuthResponseDto>('/auth/refresh', undefined, noRefresh),
  logout: () => http.post<void>('/auth/logout', undefined, noRefresh),
  me: () => http.get<PublicUserDto>('/auth/me'),
};
