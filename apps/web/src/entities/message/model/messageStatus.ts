import type { UiMessage } from './types';

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export const messageStatusLabels: Record<MessageStatus, string> = {
  sending: 'Отправляется',
  sent: 'Отправлено',
  delivered: 'Доставлено',
  read: 'Прочитано',
  failed: 'Не отправлено',
};

/** Статус выводится из серверных меток и клиентских флагов; frontend их не генерирует. */
export function messageStatusOf(message: UiMessage): MessageStatus {
  if (message.pending) return 'sending';
  if (message.failed) return 'failed';
  if (message.readAt) return 'read';
  if (message.deliveredAt) return 'delivered';
  return 'sent';
}

// Одна галочка — отправляется/отправлено, две — доставлено/прочитано; failed рисуется отдельной иконкой.
export function statusCheckPaths(status: MessageStatus): string[] {
  if (status === 'failed') return [];
  if (status === 'delivered' || status === 'read') {
    return ['M18 6 7 17l-5-5', 'm22 10-7.5 7.5L13 16'];
  }
  return ['M20 6 9 17l-5-5'];
}
