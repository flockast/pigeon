import type {
  PushPublicKeyDto,
  PushSubscribePayload,
  PushUnsubscribePayload,
} from '@pigeon/shared';
import { http } from '@shared/api/http';

export const pushApi = {
  publicKey: (): Promise<PushPublicKeyDto> =>
    http.get<PushPublicKeyDto>('/notifications/push/public-key'),
  subscribe: (payload: PushSubscribePayload): Promise<void> =>
    http.post<void>('/notifications/push/subscribe', payload),
  unsubscribe: (payload: PushUnsubscribePayload): Promise<void> =>
    http.post<void>('/notifications/push/unsubscribe', payload),
};
