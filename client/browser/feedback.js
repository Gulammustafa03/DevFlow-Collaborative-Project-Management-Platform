import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

let server;
let browser;
let baseUrl;

before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configLoader: 'runner',
    server: { host: '127.0.0.1', port: 0 }
  });
  await server.listen();
  baseUrl = `http://127.0.0.1:${server.httpServer.address().port}`;
  browser = await chromium.launch({
    executablePath: process.env.DEVFLOW_TEST_CHROMIUM || undefined
  });
});

after(async () => {
  try {
    await browser?.close();
  } finally {
    await server?.close();
  }
});

async function openPreview(context, options) {
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options });
  context.after(() => page.close());
  await page.goto(`${baseUrl}/browser/feedback.html`);
  await page.getByRole('heading', { name: 'UI feedback', exact: true }).waitFor();
  return page;
}

function button(page, name) {
  return page.getByRole('button', { name, exact: true });
}

test('a full toast stack leaves the focused control unobscured on a short, narrow screen', async (context) => {
  const page = await openPreview(context, { viewport: { width: 320, height: 568 } });
  await button(page, 'Show success').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');

  await button(page, 'Show error').focus();
  await page.keyboard.press('Control+Home');
  await page.waitForFunction(() => window.scrollY === 0);

  const result = await button(page, 'Show error').evaluate(async (focused) => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const stack = document.querySelector('.feedback-toasts');
    const control = focused.getBoundingClientRect();
    const bounds = stack.getBoundingClientRect();
    return {
      isFocused: document.activeElement === focused,
      visibleCount: stack.querySelectorAll('.feedback-toast').length,
      stackCoversControl: bounds.left < control.right && bounds.right > control.left &&
        bounds.top < control.bottom && bounds.bottom > control.top
    };
  });

  assert.deepEqual(result, { isFocused: true, visibleCount: 3, stackCoversControl: false });
});

test('confirmation moves focus to the replacement action when its trigger is removed', async (context) => {
  const page = await openPreview(context);
  const trigger = button(page, 'Remove sample project');
  const originalElement = await trigger.elementHandle();
  await trigger.click();
  assert.equal(await button(page, 'Cancel').evaluate((el) => document.activeElement === el), true);

  await page.keyboard.press('Escape');
  assert.equal(await trigger.evaluate((el) => document.activeElement === el), true);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');

  assert.equal(await originalElement.evaluate((el) => el.isConnected), false);
  const restore = button(page, 'Restore sample project');
  assert.equal(await restore.evaluate((el) => document.activeElement === el), true);
});
