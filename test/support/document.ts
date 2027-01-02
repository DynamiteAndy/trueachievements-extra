import styles from '@ta-x-scss/index.scss';
import { rootClass } from '@ta-x-ui';

import { siteCssAttribute } from '../../src/dev/capture/capture';
import { siteCssBodyClass } from '../../src/dev/capture/site-css';

import { clearPageAttributes, defaultUrl } from './blank-page';
import { readFixture } from './fixtures';

// Takes <body> off the page, as it is when our script starts (document-start). Call the function it returns to have
// the parser add it back; setHtml puts one back too, should a test end without it
export const withoutBody = (): (() => HTMLElement) => {
  const body = document.body;
  body.remove();

  return () => document.documentElement.appendChild(body);
};

// Marks the sheets setHtml's `styles` adds (`site` and `ours`, for siteViolations), which the spec setup takes off with the rest of <head> before every test (test/mocks/page.ts)
export const testStylesAttribute = 'data-ta-x-test-styles';

// The site's CSS inlined in a fixture by capture mode (src/dev/capture), which setHtml takes out of the markup
const siteCss = new RegExp(`<style ${siteCssAttribute}>([\\s\\S]*?)</style>`);

// The fixture's site CSS and our own stylesheet, with the <body> classes each starts from, as on the live page: for a
// spec that reads what CSS does (a computed display, a link's name once a label is hidden: `accessibilityViolations`)
const addStyles = (path: string, css: string | undefined): void => {
  if (css === undefined) {
    throw new Error(`${path} has no site CSS: capture it again in capture mode (live-site.md)`);
  }
  for (const [whose, text] of [
    ['site', css],
    ['ours', styles]
  ]) {
    const sheet = document.createElement('style');
    sheet.setAttribute(testStylesAttribute, whose);
    sheet.textContent = text;
    document.head.appendChild(sheet);
  }
  document.body.classList.add(...siteCssBodyClass(css), rootClass);
};

// Loads a captured page (`@ta-x-test-views/…`) as the page under test, at `opts.url`; with `opts.styles`, styled as on
// the live page (the site's CSS and ours)
export const setHtml = (path: string, opts?: { url?: string; styles?: boolean }): void => {
  if (!document.body) {
    document.documentElement.appendChild(document.createElement('body'));
  }

  clearPageAttributes();
  const markup = readFixture(path);
  // The site's CSS stays off the page unless asked for, as a <style> in the body would style every spec's page
  document.body.innerHTML = markup.replace(siteCss, '');
  document.head.querySelectorAll(`[${testStylesAttribute}]`).forEach((sheet) => sheet.remove());
  if (opts?.styles) {
    addStyles(path, siteCss.exec(markup)?.[1]);
  }

  // Always at an address, so a test without one doesn't run at the last test's
  window.location.href = opts?.url ?? defaultUrl;
};

// The page still being parsed, as it is when our document-start script runs (happy-dom's document is always parsed).
// Returns what finishing the parse does: the parser's DOMContentLoaded. A test that never calls it has the parse
// finished as it ends, or what waits for that would wait on into a later test's parse
export const stillParsing = (): (() => void) => {
  const readyState = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  let parsing = true;
  const finish = (): void => {
    parsing = false;
    readyState.mockReturnValue('interactive');
    document.dispatchEvent(new Event('DOMContentLoaded'));
  };
  onTestFinished(() => {
    if (parsing) {
      finish();
    }
  });

  return finish;
};

// The tab put in the background, as one opened with Ctrl+click starts. Returns what looking at the tab does
export const inBackground = (): (() => void) => {
  const visibility = vi.spyOn(document, 'visibilityState', 'get');
  const change = (state: DocumentVisibilityState): void => {
    visibility.mockReturnValue(state);
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
  };
  change('hidden');

  return () => change('visible');
};

// Arriving at the page from `referrer`, by a plain navigation unless `type` says otherwise (a reload, say)
export const arriveFrom = (referrer: string, type: NavigationTimingType = 'navigate'): void => {
  vi.spyOn(document, 'referrer', 'get').mockReturnValue(referrer);
  vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type } as PerformanceNavigationTiming]);
};

// Records each `type` event on the page as `read` describes it, before anything else sees it, until the test ends.
// `cancel` stops the event's default action, for a link that would load a page
export const recordEvents = <T>(type: string, read: (event: Event) => T, { cancel = false } = {}): T[] => {
  const recorded: T[] = [];
  const listening = new AbortController();
  document.addEventListener(
    type,
    (event) => {
      recorded.push(read(event));
      if (cancel) {
        event.preventDefault();
      }
    },
    { capture: true, signal: listening.signal }
  );
  onTestFinished(() => listening.abort());

  return recorded;
};

// The ids of an element's children, in order, or their class where they have no id
export const ids = (element: Element): string[] => [...element.children].map((child) => child.id || child.className);

// The prefixes components give useUniqueId, whose ids count up across the page, so a remount gets new ones
const uniqueIdPrefixes = [
  'ta-x-ask-form-field',
  'ta-x-accordion-content',
  'ta-x-accordion-header',
  'ta-x-score-bar-text',
  'ta-x-shopping-cart-confirm',
  'group',
  'playstation-trophies-svg',
  'true-trophies-glow-svg',
  'true-trophies-shine-svg',
  'xbox-achievements-svg'
];

// Markup with useUniqueId's counts taken off, for comparing the page before and after a component mounts again
export const withoutUniqueIds = (html: string): string =>
  uniqueIdPrefixes.reduce((markup, prefix) => markup.replaceAll(new RegExp(`\\b${prefix}-\\d+`, 'g'), prefix), html);
