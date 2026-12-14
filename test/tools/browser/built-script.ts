// Runs the minified script, as users install it, on captured pages in a real browser with no network, and checks that it
// starts, throws nothing and draws what it should. The specs run the source in happy-dom, and Storybook builds its own
// bundle: only this sees a fault the build or the script's header brings (a name the minifier changed, a GM_ function
// that isn't granted). Run with `pnpm test:built [--browser <path to a Chromium>]`, which builds the script first; it
// exits with an error if a page fails
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import type { Page } from 'playwright-core';

import { scriptFilename } from '../../../build/metadata.ts';
import settingsMenu from '../../../src/features/all-pages/settings-menu/styles.ts';
import { cartItem } from '../../../src/features/all-pages/shopping-cart/shopping-cart.spec-helpers.ts';
import shoppingCart from '../../../src/features/all-pages/shopping-cart/styles.ts';
import game from '../../../src/features/game/shared/styles.ts';

import { openOffline } from './offline.ts';

interface PageCheck {
  // In test/html
  fixture: string;
  // What's in Tampermonkey storage when the page opens
  stored: Record<string, unknown>;
  // Waits for what the script should draw, and throws if it doesn't come
  check: (page: Page) => Promise<void>;
}

const gearsOfWar4 = 'https://www.trueachievements.com/game/Gears-of-War-4/achievements';

const checks: PageCheck[] = [
  {
    fixture: 'home-page/header-signed-in.html',
    stored: {
      'allPages.shoppingCart': true,
      shoppingCart: JSON.stringify([
        {
          item: cartItem(Date.now(), { url: gearsOfWar4 }),
          lookup: null,
          waitingSince: null,
          failed: false,
          triedAt: null
        }
      ])
    },
    check: async (page) => {
      await page.locator(`.${settingsMenu.wrench}`).click();
      await page.locator(`.${settingsMenu.menu}`).getByRole('tab', { name: 'General' }).waitFor();
      // Its keys are listened for once the focus has moved into it
      await page.locator(`.${settingsMenu.menu}:focus`).waitFor();
      await page.keyboard.press('Escape');
      await page.locator(`.${shoppingCart.button}`).click();
      await page.locator(`.${shoppingCart.panel}`).getByRole('listitem', { name: 'Gears of War 4' }).waitFor();
    }
  },
  {
    fixture: 'game-achievements/gears-of-war-won.html',
    stored: { 'game.achievements.collapsibleGroups': true },
    check: (page) => page.locator(`.${game.collapsibleGroups}`).first().waitFor()
  },
  {
    fixture: 'sale-article/xbox-countdown-sale-2026.html',
    stored: { 'allPages.shoppingCart': true },
    check: (page) => page.locator(`.${shoppingCart.add}`).first().waitFor()
  }
];

const { values } = parseArgs({ options: { browser: { type: 'string' } } });
const root = path.resolve(import.meta.dirname, '../../..');
const script = readFileSync(path.join(root, 'dist/local', scriptFilename('prod-min')), 'utf8');
const headerValues = (key: string): string[] =>
  [...script.matchAll(new RegExp(`^// @${key} +(.+)$`, 'gm'))].map(([, value]) => value.trim());

// Tampermonkey, as the page sees it: only what the script's header grants is there, so using anything else throws
const tampermonkey = ({ stored, grants, info }: { stored: object; grants: string[]; info: object }): void => {
  const store = new Map<string, unknown>(Object.entries(stored));
  const api: Record<string, unknown> = {
    GM_getValue: (key: string, defaultValue?: unknown) => (store.has(key) ? store.get(key) : defaultValue),
    GM_setValue: (key: string, value: unknown) => store.set(key, value),
    GM_deleteValue: (key: string) => store.delete(key),
    GM_listValues: () => [...store.keys()],
    GM_addValueChangeListener: () => 1,
    GM_removeValueChangeListener: () => undefined,
    GM_openInTab: () => ({ close: () => undefined }),
    GM_addStyle: (css: string) => {
      const style = document.createElement('style');
      style.textContent = css;
      (document.head ?? document.documentElement).append(style);
      return style;
    }
  };

  Object.assign(window, { GM_info: info }, Object.fromEntries(grants.map((name) => [name, api[name]])));
};

// At document-start, as Tampermonkey runs it: once the page has its root element, which it hasn't yet when Chromium runs
// an init script
const atDocumentStart = `(() => {
  const start = () => {${script}
  };
  if (document.documentElement) {
    start();
    return;
  }
  new MutationObserver((_changes, observer) => {
    if (document.documentElement) {
      observer.disconnect();
      start();
    }
  }).observe(document, { childList: true });
})();`;

const { context, close } = await openOffline(values.browser);
// Signed in, as the captured pages are
await context.addCookies([{ name: 'GamerID', value: '1', domain: '.trueachievements.com', path: '/' }]);

const run = async ({ fixture, stored, check }: PageCheck): Promise<string[]> => {
  const html = readFileSync(path.join(root, 'test/html', fixture), 'utf8');
  // The page's address, from the capture's own note
  const address = /https:\/\/www\.trueachievements\.com[^\s,]*/.exec(html)?.[0];
  if (!address) {
    return ['its capture note has no address'];
  }

  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const wrong: string[] = [];
  page.on('pageerror', (error) => wrong.push(error.message));
  page.on('console', (message) => {
    // The refused requests (pictures, fonts) are the check's own doing
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
      wrong.push(message.text());
    }
  });
  await page.route('**/*', (route) =>
    route.request().url() === address
      ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
      : route.abort('blockedbyclient')
  );

  const info = { script: { name: headerValues('name')[0], downloadURL: headerValues('downloadURL')[0] } };
  const grants = headerValues('grant').filter((name) => name.startsWith('GM_'));
  await page.addInitScript(tampermonkey, { stored: { 'ta-x:storage-version': 7, ...stored }, grants, info });
  await page.addInitScript({ content: atDocumentStart });

  try {
    await page.goto(address, { waitUntil: 'domcontentloaded' });
    await check(page);
  } catch (error) {
    wrong.push(String(error));
  }

  return wrong;
};

const results = await Promise.all(checks.map(async (check) => ({ fixture: check.fixture, wrong: await run(check) })));
await close();

results.forEach(({ fixture, wrong }) =>
  console.log([`${wrong.length ? 'FAILED' : 'ok'}  ${fixture}`, ...wrong].join('\n    '))
);
process.exitCode = results.some(({ wrong }) => wrong.length > 0) ? 1 : 0;
