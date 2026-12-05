import { expect, test, type Browser, type Locator, type Page } from '@playwright/test';

// Случайный суффикс исключает коллизии с пользователями от предыдущих прогонов.
const suffix = crypto.randomUUID().slice(0, 6);
const alice = `alice_${suffix}`;
const bob = `bob_${suffix}`;
const settingsUser = `settings_${suffix}`;
const password = 'pigeon-demo-1';

// Шрифт лежит локально, но сценарию достаточно DOM — регрессия старого внешнего Google Fonts.
async function gotoApp(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
}

async function expectAccent(page: Page, expected: string): Promise<void> {
  const accent = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
  );
  expect(accent.toLowerCase()).toBe(expected.toLowerCase());
}

async function expectTokenColor(page: Page, locator: Locator, token: string): Promise<void> {
  const actual = await locator.evaluate((element) => getComputedStyle(element).color);
  const expected = await page.evaluate((name) => {
    const probe = document.createElement('div');
    probe.style.color = `var(${name})`;
    document.body.appendChild(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, token);
  expect(actual).toBe(expected);
}

async function expectSendButtonInsideField(page: Page): Promise<void> {
  const inputRadius = await page
    .locator('.composer-input')
    .evaluate((element) => getComputedStyle(element).borderRadius);
  expect(inputRadius).toBe('26px');

  const button = page.getByRole('button', { name: 'Отправить' });
  const inputBox = await page.locator('.composer-input').boundingBox();
  const buttonBox = await button.boundingBox();
  expect(inputBox).not.toBeNull();
  expect(buttonBox).not.toBeNull();

  if (inputBox && buttonBox) {
    expect(buttonBox.x).toBeGreaterThanOrEqual(inputBox.x);
    expect(buttonBox.x + buttonBox.width).toBeLessThanOrEqual(inputBox.x + inputBox.width);
    expect(buttonBox.y).toBeGreaterThanOrEqual(inputBox.y);
    expect(buttonBox.y + buttonBox.height).toBeLessThanOrEqual(inputBox.y + inputBox.height);
  }

  const style = await button.evaluate((element) => {
    const computed = getComputedStyle(element);
    return { radius: computed.borderRadius, background: computed.backgroundColor };
  });
  const expectedBackground = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--accent)';
    document.body.appendChild(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  });

  expect(style.radius).toBe('50%');
  expect(style.background).toBe(expectedBackground);
}

async function expectComposerAutoGrow(page: Page): Promise<void> {
  const input = page.getByRole('textbox', { name: 'Сообщение' });
  expect(await input.evaluate((element) => getComputedStyle(element).resize)).toBe('none');

  const initialBox = await input.boundingBox();
  expect(initialBox).not.toBeNull();
  await input.fill('первая\nвторая\nтретья\nчетвёртая');
  await expect
    .poll(async () => (await input.boundingBox())?.height ?? 0)
    .toBeGreaterThan((initialBox?.height ?? 0) + 10);
  await expectSendButtonInsideField(page);

  await input.fill(Array.from({ length: 20 }, (_, index) => `строка ${index + 1}`).join('\n'));
  await expect
    .poll(() => input.evaluate((element) => element.scrollHeight > element.clientHeight))
    .toBe(true);
  expect(await input.evaluate((element) => getComputedStyle(element).overflowY)).toBe('auto');
  const cappedBox = await input.boundingBox();
  expect(cappedBox?.height).toBeLessThanOrEqual(160);
  await expectSendButtonInsideField(page);

  await input.fill('');
  await expect
    .poll(async () => (await input.boundingBox())?.height ?? 0)
    .toBeLessThanOrEqual(53);
}

async function register(page: Page, username: string): Promise<void> {
  await gotoApp(page, '/register');
  await page.getByRole('textbox', { name: 'Имя пользователя' }).fill(username);
  await page.getByLabel('Пароль', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Создать аккаунт' }).click();

  await expect(page).toHaveURL(/\/chat$/);
  await expect(page.locator('.sidebar-username')).toContainText(username);
}

async function send(page: Page, body: string): Promise<void> {
  await page.getByRole('textbox', { name: 'Сообщение' }).fill(body);
  const button = page.getByRole('button', { name: 'Отправить' });
  await expect(button.locator('svg')).toHaveCount(1);
  await expect(button).toHaveText('');
  await button.click();
}

test('гость попадает на страницу входа без зацикливания refresh', async ({ page }) => {
  let refreshCalls = 0;
  let fontFileRequested = false;
  const externalFontRequests: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (url.includes('/auth/refresh')) refreshCalls += 1;
    if (url.includes('/fonts/CaskaydiaCoveNerdFontMono-Regular.ttf')) fontFileRequested = true;
    if (url.includes('fonts.googleapis.com') || url.includes('fonts.gstatic.com')) {
      externalFontRequests.push(url);
    }
  });

  await gotoApp(page, '/');

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('button', { name: 'Войти' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Имя пользователя' })).toHaveValue('');
  await expect(page.getByLabel('Пароль', { exact: true })).toHaveValue('');
  await expect(page.getByRole('textbox', { name: 'Имя пользователя' })).toHaveAttribute(
    'placeholder',
    'например, alice',
  );
  await expect(page.getByLabel('Пароль', { exact: true })).toHaveAttribute(
    'placeholder',
    'минимум 8 символов',
  );
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  expect(refreshCalls).toBeLessThanOrEqual(2);
  expect(fontFileRequested).toBe(true);
  expect(externalFontRequests).toEqual([]);

  const fontInfo = await page.evaluate(() => ({
    family: getComputedStyle(document.body).fontFamily,
    loaded: document.fonts.check('14px "CaskaydiaCove NFM"'),
  }));
  expect(fontInfo.family).toContain('CaskaydiaCove NFM');
  expect(fontInfo.loaded).toBe(true);
});

test('пароль можно показать и скрыть на формах входа и регистрации', async ({ page }) => {
  for (const path of ['/login', '/register']) {
    await gotoApp(page, path);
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
    await expectAccent(page, '#167A57');
    await expectSendButtonInsideField(page);
    await expectComposerAutoGrow(page);

    await send(page, '**жирный** текст');
    await expect(page.locator('.message-bubble strong')).toHaveText('жирный');
    const delivered = page.getByRole('img', { name: 'Доставлено' });
    await expect(delivered).toHaveCount(1);
    await expect(delivered.locator('svg path')).toHaveCount(2);
    await expectTokenColor(page, delivered, '--muted');

    await bobPage.getByRole('tab', { name: 'Контакты' }).click();
    await bobPage.getByRole('searchbox', { name: 'Поиск контактов' }).fill(alice);
    await bobPage.getByRole('button', { name: new RegExp(alice) }).click();
    await expect(bobPage.locator('.chat-header-person strong')).toHaveText(alice);
    await expect(bobPage.locator('.message-bubble strong')).toHaveText('жирный');
    await expect(bobPage.locator('.chat-list-unread')).toHaveCount(0);

    const read = page.getByRole('img', { name: 'Прочитано' });
    await expect(read).toHaveCount(1);
    await expect(read.locator('svg path')).toHaveCount(2);
    await expectTokenColor(page, read, '--accent');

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

    // Пузыри нейтральные: фон --surface, свой отличается лишь границей --line-strong.
    const ownBubbleStyle = async (): Promise<{
      background: string;
      border: string;
      expectedBackground: string;
      expectedBorder: string;
    }> =>
      page.evaluate(() => {
        const bubble = document.querySelector('.message-bubble-own') as HTMLElement | null;
        const probe = document.createElement('div');
        probe.style.backgroundColor = 'var(--surface)';
        probe.style.border = '1px solid var(--line-strong)';
        document.body.appendChild(probe);
        const probeStyle = getComputedStyle(probe);
        const expectedBackground = probeStyle.backgroundColor;
        const expectedBorder = probeStyle.borderTopColor;
        probe.remove();
        const bubbleStyle = bubble ? getComputedStyle(bubble) : null;
        return {
          background: bubbleStyle ? bubbleStyle.backgroundColor : 'missing',
          border: bubbleStyle ? bubbleStyle.borderTopColor : 'missing',
          expectedBackground,
          expectedBorder,
        };
      });
    const expectNeutralOwnBubble = async (): Promise<void> => {
      const style = await ownBubbleStyle();
      expect(style.background).toBe(style.expectedBackground);
      expect(style.border).toBe(style.expectedBorder);
    };

    await expectNeutralOwnBubble();
    const themeToggle = page.getByRole('button', { name: 'Переключить тему' });
    await themeToggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expectNeutralOwnBubble();
    await expectAccent(page, '#6FD39E');
    await expectTokenColor(page, page.getByRole('img', { name: 'Прочитано' }).first(), '--accent');
    await expectSendButtonInsideField(page);
    await themeToggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expectAccent(page, '#167A57');
    await expectTokenColor(page, page.getByRole('img', { name: 'Прочитано' }).first(), '--accent');

    await bobContext.close();
    await expect(page.locator('.presence-badge')).toContainText('был(а) в сети');

    await page.reload();
    await expect(page).not.toHaveURL(/\/login$/);
    await expect(page.locator('.message-bubble strong')).toHaveText('жирный');
  });

  test('мобильный чат показывает chevron и открывается в конце переписки', async ({ browser }) => {
    const mobileUser = `mobile_${suffix}`;
    const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await mobileContext.newPage();
    await register(page, mobileUser);

    const peerContext = await browser.newContext();
    const peerPage = await peerContext.newPage();
    await register(peerPage, `${mobileUser}_peer`);

    await page.getByRole('tab', { name: 'Контакты' }).click();
    await page.getByRole('searchbox', { name: 'Поиск контактов' }).fill(`${mobileUser}_peer`);
    await page.getByRole('button', { name: new RegExp(`${mobileUser}_peer`) }).click();
    await expect(page).toHaveURL(/\/chat\/[^/]+$/);

    const backButton = page.getByRole('button', { name: 'К списку чатов' });
    await expect(backButton.locator('svg')).toHaveCount(1);
    await expect(backButton.locator('svg path')).toHaveAttribute('d', 'm15 18-6-6 6-6');
    await expect(backButton).toHaveText('');
    const backBox = await backButton.boundingBox();
    expect(backBox?.width).toBeGreaterThanOrEqual(44);
    expect(backBox?.height).toBeGreaterThanOrEqual(44);

    const backStyle = await backButton.evaluate((element) => {
      const computed = getComputedStyle(element);
      return { background: computed.backgroundColor, color: computed.color };
    });
    const expectedBackStyle = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.backgroundColor = 'var(--accent-soft)';
      probe.style.color = 'var(--accent)';
      document.body.appendChild(probe);
      const computed = getComputedStyle(probe);
      const result = { background: computed.backgroundColor, color: computed.color };
      probe.remove();
      return result;
    });
    expect(backStyle).toEqual(expectedBackStyle);

    for (let index = 0; index < 12; index += 1) {
      await send(page, `сообщение ${index + 1}`);
    }
    const thread = page.locator('.chat-window');
    await expect
      .poll(() =>
        thread.evaluate((element) => element.scrollHeight - element.clientHeight),
      )
      .toBeGreaterThan(20);
    await thread.evaluate((element) => {
      element.scrollTop = 0;
    });
    await expect
      .poll(() =>
        thread.evaluate((element) => element.scrollHeight - element.clientHeight - element.scrollTop),
      )
      .toBeGreaterThan(2);

    await backButton.click();
    await expect(page).toHaveURL(/\/chat$/);
    await page.locator('.chat-list-item', { hasText: `${mobileUser}_peer` }).first().click();
    await expect(page).toHaveURL(/\/chat\//);
    await expect
      .poll(() =>
        thread.evaluate((element) => element.scrollHeight - element.clientHeight - element.scrollTop),
      )
      .toBeLessThanOrEqual(2);

    await peerContext.close();
    await mobileContext.close();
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

    const logoutButton = page.getByRole('button', { name: 'Выйти' });
    await expect(logoutButton.locator('svg')).toHaveCount(1);
    await expect(logoutButton).toHaveText('');
    await logoutButton.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Вы уверены, что хотите выйти?');
    await expect(dialog.getByRole('button', { name: 'Выйти' })).toHaveText('Выйти');
    await dialog.getByRole('button', { name: 'Отмена' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/chat$/);

    await page.getByRole('button', { name: 'Выйти' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Выйти' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
