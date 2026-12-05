import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

let alice: string;
let bob: string;
const password = 'pigeon-demo-1';
const chatIdPattern = /\/chat\/[0-9a-f-]{36}$/;

async function register(page: Page, username: string): Promise<void> {
  await page.goto('/register');
  await page.getByRole('textbox', { name: 'Имя пользователя' }).fill(username);
  await page.getByLabel('Пароль', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Создать аккаунт' }).click();
  await expect(page).toHaveURL(/\/chat$/);
}

async function send(page: Page, body: string): Promise<void> {
  await page.getByRole('textbox', { name: 'Сообщение' }).fill(body);
  await page.getByRole('button', { name: 'Отправить' }).click();
}

async function openChatWithBob(page: Page): Promise<void> {
  await page.getByRole('tab', { name: 'Контакты' }).click();
  await page.getByRole('searchbox', { name: 'Поиск контактов' }).fill(bob);
  await page.getByRole('button', { name: new RegExp(bob) }).click();
  await expect(page).toHaveURL(chatIdPattern);
}

async function makeBobContext(browser: Browser): Promise<BrowserContext> {
  return browser.newContext();
}

test.describe('уведомления', () => {
  test.beforeEach(() => {
    // Длина username ограничена 20 символами.
    const suffix = crypto.randomUUID().slice(0, 6);
    alice = `notify_alice_${suffix}`;
    bob = `notify_bob_${suffix}`;
  });

  test('toast появляется в закрытом чате и открывает его по клику', async ({ page, browser }) => {
    await register(page, alice);

    const bobContext = await makeBobContext(browser);
    const bobPage = await bobContext.newPage();
    await register(bobPage, bob);

    await openChatWithBob(page);
    await bobPage.reload();
    await expect(bobPage.locator('.chat-list-item')).toHaveCount(1);

    await send(page, 'привет из закрытого чата');

    const toast = bobPage.locator('.toast-item');
    await expect(toast).toHaveCount(1);
    await expect(toast.locator('.toast-sender')).toHaveText(alice);
    await expect(toast.locator('.toast-body')).toHaveText('привет из закрытого чата');

    await toast.locator('.toast-open').click();
    await expect(bobPage).toHaveURL(chatIdPattern);
    await expect(bobPage.locator('.chat-header-person strong')).toHaveText(alice);
    await expect(bobPage.locator('.toast-item')).toHaveCount(0);

    await send(page, 'второе сообщение');
    await expect(bobPage.locator('.message-bubble').last()).toContainText('второе сообщение');
    await expect(bobPage.locator('.toast-item')).toHaveCount(0);

    await bobContext.close();
  });

  test('в скрытой вкладке показывается системное уведомление', async ({ page, browser }) => {
    await register(page, alice);

    const bobContext = await makeBobContext(browser);
    await bobContext.addInitScript(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      localStorage.setItem('pigeon-notifications', 'on');
      class NotificationStub {
        static permission = 'granted';
        static requestPermission = async () => 'granted';
        constructor(
          public title: string,
          public options?: NotificationOptions,
        ) {
          const calls = (window as unknown as { __notifications?: unknown[] }).__notifications ?? [];
          calls.push({ title, options });
          (window as unknown as { __notifications?: unknown[] }).__notifications = calls;
        }
      }
      (window as unknown as { Notification?: unknown }).Notification = NotificationStub;
    });
    const bobPage = await bobContext.newPage();
    await register(bobPage, bob);

    await openChatWithBob(page);
    // Чат создан после подключения Боба — обновляем список, чтобы имя отправителя было известно.
    await bobPage.reload();
    await expect(bobPage.locator('.chat-list-item')).toHaveCount(1);

    await send(page, 'уведомление в фоне');

    await expect
      .poll(async () =>
        bobPage.evaluate(
          () =>
            (window as unknown as { __notifications?: Array<{ title: string; options?: { body?: string } }> })
              .__notifications ?? [],
        ),
      )
      .toEqual([
        expect.objectContaining({
          title: alice,
          options: expect.objectContaining({ body: 'уведомление в фоне' }),
        }),
      ]);

    await bobContext.close();
  });

  test('тумблер включает уведомления и подписывает Push через REST', async ({ page }) => {
    const subscribed: string[] = [];
    await page.addInitScript(() => {
      class NotificationStub {
        static permission = 'granted';
        static requestPermission = async () => 'granted';
      }
      (window as unknown as { Notification?: unknown }).Notification = NotificationStub;
      const subscription = {
        endpoint: 'https://push.example.com/subscription/e2e',
        toJSON: () => ({
          endpoint: 'https://push.example.com/subscription/e2e',
          keys: { p256dh: 'p256dh', auth: 'auth' },
        }),
        unsubscribe: async () => true,
      };
      const registration = {
        pushManager: {
          getSubscription: async () => null,
          subscribe: async () => subscription,
        },
      };
      Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        value: {
          register: async () => registration,
          getRegistration: async () => registration,
        },
      });
      Object.defineProperty(window, 'PushManager', { configurable: true, value: class {} });
    });
    await page.route('**/api/notifications/push/**', async (route) => {
      const url = route.request().url();
      if (url.includes('public-key')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ publicKey: 'AQID' }),
        });
        return;
      }
      subscribed.push(url);
      await route.fulfill({ status: 204, body: '' });
    });

    await register(page, alice);
    const toggle = page.getByRole('button', { name: 'Включить уведомления' });
    await toggle.click();

    await expect(page.getByRole('button', { name: 'Выключить уведомления' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect
      .poll(() => subscribed.some((url) => url.includes('/notifications/push/subscribe')))
      .toBe(true);
  });
});
