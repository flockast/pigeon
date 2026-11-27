import type { MessageDto } from '@pigeon/shared';

/** Сообщение истории плюс клиентские флаги оптимистичной отправки. */
export interface UiMessage extends MessageDto {
  pending?: boolean;
  failed?: boolean;
  tempId?: string;
}
