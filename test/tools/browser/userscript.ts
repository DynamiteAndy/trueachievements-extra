// Runs a built script in a page as Tampermonkey would, for the checks in this folder
import type { Page } from 'playwright-core';

const versionKey = 'ta-x:storage-version';

// What Tampermonkey takes from a script's header
export const headerOf = (script: string): { grants: string[]; info: object } => {
  const values = (key: string): string[] =>
    [...script.matchAll(new RegExp(`^// @${key} +(.+)$`, 'gm'))].map(([, value]) => value.trim());

  return {
    grants: values('grant').filter((name) => name.startsWith('GM_')),
    info: { script: { name: values('name')[0], downloadURL: values('downloadURL')[0] } }
  };
};

// Tampermonkey, as the page sees it: only what the script's header grants is there, so using anything else throws
export const tampermonkey = ({ stored, grants, info }: { stored: object; grants: string[]; info: object }): void => {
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

// The storage version the script saved once its migrations had run: a page opened with it has none left to run, as for
// someone who already uses the script
export const migratedStorage = async (page: Page): Promise<Record<string, unknown>> => {
  const version: unknown = await page.evaluate((key) => GM_getValue(key), versionKey);
  if (version === undefined) {
    throw new Error('the script saved no storage version');
  }

  return { [versionKey]: version };
};

// At document-start, as Tampermonkey runs it: once the page has its root element, which it hasn't yet when Chromium runs
// an init script
export const atDocumentStart = (script: string): string => `(() => {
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
