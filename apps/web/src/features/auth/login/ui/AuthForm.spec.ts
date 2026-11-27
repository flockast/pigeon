import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import AuthForm from './AuthForm.vue';

function mountForm(mode: 'login' | 'register' = 'login') {
  return mount(AuthForm, { props: { mode, loading: false, error: '' } });
}

describe('AuthForm', () => {
  it('переключает видимость пароля и доступность кнопки', async () => {
    const wrapper = mountForm();

    const password = () => wrapper.get('input[name="password"]');
    expect(password().attributes('type')).toBe('password');

    await wrapper.get('button[aria-label="Показать пароль"]').trigger('click');
    expect(password().attributes('type')).toBe('text');
    expect(wrapper.get('button[aria-label="Скрыть пароль"]').attributes('aria-pressed')).toBe('true');

    await wrapper.get('button[aria-label="Скрыть пароль"]').trigger('click');
    expect(password().attributes('type')).toBe('password');
    expect(wrapper.get('button[aria-label="Показать пароль"]').attributes('aria-pressed')).toBe(
      'false',
    );
  });

  it('видимый пароль отправляется без изменений', async () => {
    const wrapper = mountForm('register');

    await wrapper.get('input[name="username"]').setValue('alice');
    await wrapper.get('input[name="password"]').setValue('pigeon-demo-1');
    await wrapper.get('button[aria-label="Показать пароль"]').trigger('click');
    await wrapper.get('form').trigger('submit');

    expect(wrapper.emitted('submit')?.[0]).toEqual([
      { username: 'alice', password: 'pigeon-demo-1' },
    ]);
  });

  it('кнопка глазика не отправляет форму', async () => {
    const wrapper = mountForm();

    await wrapper.get('button[aria-label="Показать пароль"]').trigger('click');

    expect(wrapper.emitted('submit')).toBeUndefined();
  });
});
