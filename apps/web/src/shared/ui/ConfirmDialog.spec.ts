import { mount } from '@vue/test-utils';
import { onTestFinished, describe, expect, it } from 'vitest';
import ConfirmDialog from './ConfirmDialog.vue';

function openDialog() {
  const wrapper = mount(ConfirmDialog, {
    props: {
      open: false,
      title: 'Выйти из Pigeon?',
      message: 'Вы уверены, что хотите выйти?',
      confirmLabel: 'Выйти',
      cancelLabel: 'Отмена',
    },
    attachTo: document.body,
  });
  onTestFinished(() => wrapper.unmount());
  return wrapper;
}

function dialogElement(): HTMLElement {
  const dialog = document.body.querySelector('[role="dialog"]');
  if (!dialog) throw new Error('Диалог не отрисован');
  return dialog as HTMLElement;
}

describe('ConfirmDialog', () => {
  it('показывает вопрос и ставит фокус на «Отмена»', async () => {
    const wrapper = openDialog();
    await wrapper.setProps({ open: true });
    await new Promise((resolve) => setTimeout(resolve, 0));

    const dialog = dialogElement();
    expect(dialog.textContent).toContain('Вы уверены, что хотите выйти?');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement?.textContent?.trim()).toBe('Отмена');
    expect(wrapper.emitted('confirm')).toBeUndefined();
  });

  it('Escape и клик по фону отменяют выход', async () => {
    const wrapper = openDialog();
    await wrapper.setProps({ open: true });
    const dialog = dialogElement();

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    document.body.querySelector('.confirm-overlay')?.dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );

    expect(wrapper.emitted('cancel')).toHaveLength(2);
    expect(wrapper.emitted('confirm')).toBeUndefined();
  });

  it('кнопка подтверждения эмитит confirm', async () => {
    const wrapper = openDialog();
    await wrapper.setProps({ open: true });
    const confirm = [...dialogElement().querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Выйти'),
    );

    expect(confirm).toBeDefined();
    confirm?.click();

    expect(wrapper.emitted('confirm')).toHaveLength(1);
    expect(wrapper.emitted('cancel')).toBeUndefined();
  });

  it('не рендерится, когда закрыт', () => {
    openDialog();
    expect(document.body.querySelector('[role="dialog"]')).toBeNull();
  });
});
