import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import type { UiMessage } from '../model/types';
import MessageBubble from './MessageBubble.vue';

function makeMessage(overrides: Partial<UiMessage> = {}): UiMessage {
  return {
    id: 'm1',
    chatId: 'chat-1',
    senderId: 'me',
    body: 'текст',
    deliveredAt: null,
    readAt: null,
    createdAt: new Date(2026, 0, 1, 10, 0, 0).toISOString(),
    ...overrides,
  };
}

function mountBubble(message: UiMessage, own = true) {
  return mount(MessageBubble, {
    props: { message, own },
    global: { stubs: { MarkdownMessage: true } },
  });
}

describe('MessageBubble', () => {
  it('отображает время сообщения моношрифтом', () => {
    const wrapper = mountBubble(makeMessage());

    expect(wrapper.get('.message-bubble-time').text()).toBe('10:00');
    expect(wrapper.get('.message-bubble-meta').classes()).toContain('mono');
  });

  it('одной галочкой показывает отправляющееся и отправленное сообщение', () => {
    const sending = mountBubble(makeMessage({ pending: true }));
    const sent = mountBubble(makeMessage());

    for (const [wrapper, label] of [
      [sending, 'Отправляется'],
      [sent, 'Отправлено'],
    ] as const) {
      const status = wrapper.get('.message-status');
      expect(status.attributes('role')).toBe('img');
      expect(status.attributes('aria-label')).toBe(label);
      expect(status.attributes('title')).toBe(label);
      expect(status.findAll('svg path')).toHaveLength(1);
      expect(status.get('svg').attributes('aria-hidden')).toBe('true');
      expect(status.text()).toBe('');
    }

    expect(sending.get('.message-status').classes()).toContain('message-status-sending');
    expect(sent.get('.message-status').classes()).toContain('message-status-sent');
  });

  it('двумя галочками показывает доставленное сообщение', () => {
    const wrapper = mountBubble(makeMessage({ deliveredAt: '2026-01-01T10:01:00.000Z' }));
    const status = wrapper.get('.message-status');

    expect(status.attributes('aria-label')).toBe('Доставлено');
    expect(status.classes()).toContain('message-status-delivered');
    expect(status.findAll('svg path')).toHaveLength(2);
    expect(wrapper.get('.message-bubble-meta').text()).not.toContain('Доставлено');
  });

  it('двумя акцентными галочками показывает прочитанное сообщение', () => {
    const wrapper = mountBubble(
      makeMessage({
        deliveredAt: '2026-01-01T10:01:00.000Z',
        readAt: '2026-01-01T10:02:00.000Z',
      }),
    );
    const status = wrapper.get('.message-status');

    expect(status.attributes('aria-label')).toBe('Прочитано');
    expect(status.classes()).toContain('message-status-read');
    expect(status.findAll('svg path')).toHaveLength(2);
  });

  it('красной иконкой показывает неотправленное сообщение', () => {
    const wrapper = mountBubble(makeMessage({ failed: true }));
    const status = wrapper.get('.message-status');

    expect(status.attributes('aria-label')).toBe('Не отправлено');
    expect(status.classes()).toContain('message-status-failed');
    expect(status.find('svg circle').exists()).toBe(true);
    expect(status.findAll('svg path')).toHaveLength(2);
  });

  it('не показывает статус у сообщения собеседника', () => {
    const wrapper = mountBubble(makeMessage({ readAt: '2026-01-01T10:02:00.000Z' }), false);

    expect(wrapper.find('.message-status').exists()).toBe(false);
    expect(wrapper.find('.message-bubble-own').exists()).toBe(false);
    expect(wrapper.get('.message-bubble-time').text()).toBe('10:00');
  });
});
