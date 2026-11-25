import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export const REFRESH_COOKIE = 'pigeon_refresh';

type CookieRequest = Request & { cookies?: Record<string, string | undefined> };

export const RefreshToken = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string | undefined => {
    const request = context.switchToHttp().getRequest<CookieRequest>();
    return request.cookies?.[REFRESH_COOKIE];
  },
);
