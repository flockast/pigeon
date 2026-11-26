import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UiMessage } from '../stores/messages';
import ChatWindow from './ChatWindow.vue';

function makeMessage(id: string, overrides: Partial<UiMessage> = {}): UiMessage {
  return {
    id,
    chatId: 'chat-1',
    senderId: 'me',
    body: id,
    deliveredAt: null,
    readAt: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    ...overrides,
  };
}

function mountWindow(chatId: string | null, messages: UiMessage[]) {
  return mount(ChatWindow, {
    props: { chatId, messages, currentUserId: 'me' },
    global: { stubs: { MessageBubble: true } },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ChatWindow', () => {
  it('прокручивает ленту в конец при открытии и смене чата', async () => {
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(500);
    const wrapper = mountWindow('chat-1', [makeMessage('m1')]);
    await flushPromises();

    const thread = wrapper.get('.chat-window').element as HTMLElement;
    expect(thread.scrollTop).toBe(500);

    thread.scrollTop = 0;
    await wrapper.setProps({ chatId: 'chat-2' });
    await flushPromises();
    expect(thread.scrollTop).toBe(500);
  });

  it('прокручивает при новом сообщении, но не при смене статуса доставки', async () => {
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(500);
    const wrapper = mountWindow('chat-1', [makeMessage('m1')]);
    await flushPromises();

    const thread = wrapper.get('.chat-window').element as HTMLElement;
    thread.scrollTop = 0;
    await wrapper.setProps({
      messages: [makeMessage('m1', { deliveredAt: '2026-01-01T10:01:00.000Z' })],
    });
    await flushPromises();
    expect(thread.scrollTop).toBe(0);

    await wrapper.setProps({ messages: [makeMessage('m1'), makeMessage('m2')] });
    await flushPromises();
    expect(thread.scrollTop).toBe(500);
  });
});
