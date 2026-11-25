import { expect, test, type Browser, type Page } from '@playwright/test';

const suffix = Date.now().toString(36).slice(-6);
const alice = `alice_${suffix}`;
const bob = `bob_${suffix}`;
const settingsUser = `settings_${suffix}`;
const password = 'pigeon-demo-1';

async function register(page: Page, username: string): Promise<void> {
  await page.goto('/register');
  await page.getByRole('textbox', { name: 'Имя пользователя' }).fill(username);
  await page.getByLabel('Пароль', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Создать аккаунт' }).click();

  await expect(page).toHaveURL(/\/chat$/);
  await expect(page.locator('.sidebar-username')).toContainText(username);
}

async function send(page: Page, body: string): Promise<void> {
  await page.getByRole('textbox', { name: 'Сообщение' }).fill(body);
  await page.getByRole('button', { name: 'Отправить' }).click();
}

test('гость попадает на страницу входа без зацикливания refresh', async ({ page }) => {
  let refreshCalls = 0;
  page.on('request', (request) => {
    if (request.url().includes('/auth/refresh')) refreshCalls += 1;
  });

  await page.goto('/');

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('button', { name: 'Войти' })).toBeVisible();
  await page.waitForTimeout(500);
  expect(refreshCalls).toBeLessThanOrEqual(2);
});

test('пароль можно показать и скрыть на формах входа и регистрации', async ({ page }) => {
  for (const path of ['/login', '/register']) {
    await page.goto(path);
    const password = page.getByLabel('Пароль', { exact: true });

    await expect(password).toHaveAttribute('type', 'password');

    const inputBox = await password.boundingBox();
    const toggleBox = await page.getByRole('button', { name: 'Показать пароль' }).boundingBox();
    expect(inputBox).not.toBeNull();
    expect(toggleBox).not.toBeNull();
    if (inputBox && toggleBox) {
      expect(toggleBox.x).toBeGreaterThanOrEqual(inputBox.x);
      expect(toggleBox.x + toggleBox.width).toBeLessThanOrEqual(inputBox.x + inputBox.width);
      expect(toggleBox.y).toBeGreaterThanOrEqual(inputBox.y);
      expect(toggleBox.y + toggleBox.height).toBeLessThanOrEqual(inputBox.y + inputBox.height);
    }

    await page.getByRole('button', { name: 'Показать пароль' }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Скрыть пароль' }).click();
    await expect(password).toHaveAttribute('type', 'password');
  }
});

test.describe('полный сценарий переписки', () => {
  test('два собеседника обмениваются markdown-сообщением', async ({ page, browser }: { page: Page; browser: Browser }) => {
    await register(page, alice);

    const bobContext = await browser.newContext();
    const bobPage = await bobContext.newPage();
    await register(bobPage, bob);

    await page.getByRole('tab', { name: 'Контакты' }).click();
    await page.getByRole('searchbox', { name: 'Поиск контактов' }).fill(bob);
    await page.getByRole('button', { name: new RegExp(bob) }).click();
    await expect(page).toHaveURL(/\/chat\//);
    await expect(page.locator('.chat-header-person strong')).toHaveText(bob);
    await expect(page.getByRole('tab', { name: 'Чаты' })).toHaveAttribute('aria-selected', 'true');

    await send(page, '**жирный** текст');
    await expect(page.locator('.message-bubble strong')).toHaveText('жирный');
    await expect(page.locator('.message-bubble-meta')).toContainText('доставлено');

    await bobPage.getByRole('tab', { name: 'Контакты' }).click();
    await bobPage.getByRole('searchbox', { name: 'Поиск контактов' }).fill(alice);
    await bobPage.getByRole('button', { name: new RegExp(alice) }).click();
    await expect(bobPage.locator('.chat-header-person strong')).toHaveText(alice);
    await expect(bobPage.locator('.message-bubble strong')).toHaveText('жирный');
    await expect(bobPage.locator('.chat-list-unread')).toHaveCount(0);

    await expect(page.locator('.message-bubble-meta')).toContainText('прочитано');

    await send(page, '<script>window.__pigeonPwned = 1</script>');
    await expect(page.locator('.message-bubble script')).toHaveCount(0);
    expect(await page.evaluate(() => '__pigeonPwned' in window)).toBe(false);

    await send(page, '- первый\n- второй');
    await expect(page.locator('.message-bubble ul li')).toHaveCount(2);
    await expect(bobPage.locator('.message-bubble ul li')).toHaveCount(2);

    const threadMaxWidth = await page
      .locator('.chat-window-thread')
      .evaluate((element) => getComputedStyle(element).maxWidth);
    expect(threadMaxWidth).toBe('none');

    await bobContext.close();
    await expect(page.locator('.presence-badge')).toContainText('был(а) в сети');

    await page.reload();
    await expect(page).not.toHaveURL(/\/login$/);
    await expect(page.locator('.message-bubble strong')).toHaveText('жирный');
  });

  test('тема переключается, сохраняется, а выход требует подтверждения', async ({ page }) => {
    await register(page, settingsUser);
    const toggle = page.getByRole('button', { name: 'Переключить тему' });

    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page).not.toHaveURL(/\/login$/);

    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.getByRole('button', { name: 'Выйти' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Вы уверены, что хотите выйти?');
    await dialog.getByRole('button', { name: 'Отмена' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/chat$/);

    await page.getByRole('button', { name: 'Выйти' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Выйти' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
