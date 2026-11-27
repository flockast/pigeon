import type { PublicUserDto } from '@pigeon/shared';
import { http } from '@shared/api/http';

export const usersApi = {
  search: (prefix: string, signal?: AbortSignal): Promise<PublicUserDto[]> =>
    http.get<PublicUserDto[]>(`/users?search=${encodeURIComponent(prefix)}`, { signal }),
};
