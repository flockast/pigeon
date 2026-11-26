import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MessageComposer from './MessageComposer.vue';

function mountComposer(modelValue = '') {
  return mount(MessageComposer, {
    props: { modelValue, 'onUpdate:modelValue': () => undefined },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('MessageComposer', () => {
  it('кнопка отправки — иконка внутри поля с доступным именем', async () => {
    const wrapper = mountComposer();
    const field = wrapper.get('.composer-field');
    const button = wrapper.get('button[aria-label="Отправить"]');

    expect(field.find('textarea').exists()).toBe(true);
    expect(field.find('button').exists()).toBe(true);
    expect(button.text()).toBe('');
    expect(button.find('svg').exists()).toBe(true);
    expect(button.attributes('title')).toBe('Отправить');
    expect(button.attributes('disabled')).toBeDefined();

    await wrapper.setProps({ modelValue: 'текст' });
    expect(button.attributes('disabled')).toBeUndefined();
  });

  it('Enter отправляет сообщение без Shift', async () => {
    const wrapper = mountComposer('текст');

    await wrapper.get('textarea').trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('send')).toHaveLength(1);

    await wrapper.get('textarea').trigger('keydown', { key: 'Enter', shiftKey: true });
    expect(wrapper.emitted('send')).toHaveLength(1);
  });

  it('textarea растёт по содержимому и ограничивается максимумом', async () => {
    const scrollHeight = vi
      .spyOn(Element.prototype, 'scrollHeight', 'get')
      .mockReturnValue(120);
    const wrapper = mountComposer('первая\nвторая');
    await flushPromises();

    const input = wrapper.get('textarea').element as HTMLTextAreaElement;
    expect(input.style.height).toBe('120px');
    expect(input.style.overflowY).toBe('hidden');

    scrollHeight.mockReturnValue(220);
    await wrapper.setProps({ modelValue: 'много\nстрок' });
    await flushPromises();
    expect(input.style.height).toBe('160px');
    expect(input.style.overflowY).toBe('auto');

    scrollHeight.mockReturnValue(52);
    await wrapper.setProps({ modelValue: '' });
    await flushPromises();
    expect(input.style.height).toBe('52px');
    expect(input.style.overflowY).toBe('hidden');
  });
});
