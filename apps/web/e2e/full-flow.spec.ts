import { expect, test, type Browser, type Page } from '@playwright/test';

const suffix = Date.now().toString(36).slice(-6);
const alice = `alice_${suffix}`;
const bob = `bob_${suffix}`;
const password = 'pigeon-demo-1';

async function register(page: Page, username: string): Promise<void> {
  await page.goto('/register');
  await page.getByRole('textbox', { name: 'Имя пользователя' }).fill(username);
  await page.getByLabel('Пароль').fill(password);
  await page.getByRole('button', { name: 'Создать аккаунт' }).click();

  await expect(page).toHaveURL(/\/chat$/);
  await expect(page.getByText('на связи')).toBeVisible();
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

test.describe('полный сценарий переписки', () => {
  test('два собеседника обмениваются markdown-сообщением', async ({ page, browser }: { page: Page; browser: Browser }) => {
    await register(page, alice);

    const bobContext = await browser.newContext();
    const bobPage = await bobContext.newPage();
    await register(bobPage, bob);

    await page.getByPlaceholder('username').fill(bob);
    await page.getByRole('button', { name: new RegExp(bob) }).click();
    await expect(page.locator('.chat-header-person strong')).toHaveText(bob);

    await send(page, '**жирный** текст');
    await expect(page.locator('.message-bubble strong')).toHaveText('жирный');
    await expect(page.locator('.message-bubble-meta')).toContainText('доставлено');

    await bobPage.getByRole('button', { name: new RegExp(alice) }).click();
    await expect(bobPage.locator('.chat-header-person strong')).toHaveText(alice);
    await expect(bobPage.locator('.message-bubble strong')).toHaveText('жирный');
    await expect(bobPage.locator('.chat-list-unread')).toHaveCount(0);

    await expect(page.locator('.message-bubble-meta')).toContainText('прочитано');

    await send(page, '<script>window.__pigeonPwned = 1</script>');
    await expect(page.locator('.message-bubble script')).toHaveCount(0);
    expect(await page.evaluate(() => '__pigeonPwned' in window)).toBe(false);

    await bobContext.close();
    await expect(page.locator('.presence-badge')).toContainText('был(а) в сети');

    await page.reload();
    await expect(page).not.toHaveURL(/\/login$/);
    await expect(page.locator('.message-bubble strong')).toHaveText('жирный');
  });
});
