import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotificationToast } from '@entities/notification';
import ToastStack from './ToastStack.vue';

const item: NotificationToast = {
  id: 'm1',
  chatId: 'chat-1',
  senderName: 'bob',
  body: 'привет',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('ToastStack', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('открывает чат по клику и закрывает по кнопке', async () => {
    const wrapper = mount(ToastStack, { props: { items: [item] } });

    await wrapper.get('.toast-open').trigger('click');
    await wrapper.get('.toast-close').trigger('click');

    expect(wrapper.emitted('open')).toEqual([['chat-1']]);
    expect(wrapper.emitted('dismiss')).toEqual([['m1']]);
    expect(wrapper.get('.toast-close').attributes('aria-label')).toBe('Закрыть уведомление');
  });

  it('сам закрывается через 5 секунд и убирает таймеры при размонтировании', () => {
    const wrapper = mount(ToastStack, { props: { items: [item] } });

    vi.advanceTimersByTime(5000);
    const emitted = wrapper.emitted('dismiss');
    expect(emitted).toEqual([['m1']]);

    wrapper.unmount();
    vi.advanceTimersByTime(5000);
    expect(emitted).toHaveLength(1);
  });
});
