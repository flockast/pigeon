import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import SidebarTabs from './SidebarTabs.vue';

describe('SidebarTabs', () => {
  it('показывает активный таб и эмитит выбор', async () => {
    const wrapper = mount(SidebarTabs, { props: { modelValue: 'chats' } });

    const tabs = wrapper.findAll('[role="tab"]');
    expect(tabs.map((tab) => tab.text())).toEqual(['Чаты', 'Контакты']);
    expect(tabs[0]?.attributes('aria-selected')).toBe('true');

    await tabs[1]?.trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['contacts']);

    await wrapper.setProps({ modelValue: 'contacts' });
    expect(wrapper.findAll('[role="tab"]')[1]?.attributes('aria-selected')).toBe('true');
  });
});
