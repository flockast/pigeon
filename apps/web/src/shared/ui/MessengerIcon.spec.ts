import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import MessengerIcon from './MessengerIcon.vue';

describe('MessengerIcon', () => {
  it('декоративный и не интерактивный', () => {
    const wrapper = mount(MessengerIcon);

    expect(wrapper.attributes('aria-hidden')).toBe('true');
    expect(wrapper.find('button').exists()).toBe(false);
  });

  it('рисует силуэт голубя акцентом внутри бейджа', () => {
    const wrapper = mount(MessengerIcon);

    expect(wrapper.find('rect').attributes('fill')).toBe('var(--accent-soft)');
    expect(wrapper.find('g').attributes('fill')).toBe('var(--accent)');
    expect(wrapper.find('g').attributes('fill-rule')).toBe('evenodd');
    expect(wrapper.find('path').attributes('d')).toContain('M160.8 96.5');
  });
});
