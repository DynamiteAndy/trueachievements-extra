import openMenuPage from '@ta-x-test-views/xbox-sales/sale-list-with-hot-content.html?raw';

import { siteCssAttribute } from '../../src/dev/capture/capture';

// A captured page's markup (a test/html fixture read with ?raw) for a story to render: the inside of `.main` (the page's
// columns), or of another part. Its images load from the site through Storybook's server (main.ts)
export const siteMarkup = (html: string, part = '.main'): string =>
  new DOMParser().parseFromString(html, 'text/html').querySelector(part)?.innerHTML ?? '';

// A captured page with more CSS after its own
const withCss = (html: string, added: string): string => {
  const page = new DOMParser().parseFromString(html, 'text/html');
  const css = page.querySelector(`style[${siteCssAttribute}]`);
  if (!css) {
    return html;
  }

  css.textContent = `${css.textContent}\n${added}`;
  return page.documentElement.outerHTML;
};

// A captured page (for `sitePage`) with the site CSS of other captures added after its own, for a story that puts their
// parts beside it (a page's main column and its side column captured on their own). Its own CSS comes first, so its
// <body> classes are the ones read
export const withSiteCssOf = (html: string, ...others: string[]): string =>
  withCss(
    html,
    others
      .map(
        (other) =>
          new DOMParser().parseFromString(other, 'text/html').querySelector(`style[${siteCssAttribute}]`)
            ?.textContent ?? ''
      )
      .join('\n')
  );

// The same, adding only the other capture's rules whose selectors match `about`: for a part a story draws that this page
// had none of when captured (so its capture lacks the site's rules for it), without the rest of the other page's CSS
export const withSiteRulesOf = (html: string, other: string, about: RegExp): string => {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(
    new DOMParser().parseFromString(other, 'text/html').querySelector(`style[${siteCssAttribute}]`)?.textContent ?? ''
  );
  // In a media query too: without those, the plain ones added would undo the page's own
  const matching = (rules: CSSRuleList): string[] =>
    [...rules].flatMap((rule) => {
      if (rule instanceof CSSMediaRule) {
        const inside = matching(rule.cssRules);
        return inside.length > 0 ? [`@media ${rule.conditionText} { ${inside.join('\n')} }`] : [];
      }

      return rule instanceof CSSStyleRule && about.test(rule.selectorText) ? [rule.cssText] : [];
    });

  return withCss(html, matching(sheet.cssRules).join('\n'));
};

// The site's CSS for an open menu, which a page captured with its menus closed lacks
export const withSiteMenuCss = (html: string): string =>
  withSiteRulesOf(html, openMenuPage, /_Options"\]|\.menubutton\.dropped/);

// The site's script behind a captured page's menu buttons (View and Filter, Edit values), standing in for it: a click
// on a button opens or closes its menu and turns its arrow, and one on the menu's cross, there on phones, closes it.
// Returns its stop
export const siteMenus = (page: HTMLElement): (() => void) => {
  const onClick = (event: MouseEvent) => {
    const target = event.target as Element;
    const closing = target.closest('.dd-close')?.closest('ul[id$="_Options"]');
    const button = closing
      ? page.querySelector<HTMLElement>(`#${closing.id.replace(/_Options$/, '')}`)
      : target.closest<HTMLElement>('a.menubutton[id]');
    const menu = button && page.querySelector<HTMLElement>(`#${button.id}_Options`);
    if (!menu) {
      return;
    }

    event.preventDefault();
    const dropped = button.classList.toggle('dropped');
    const arrow = button.querySelector('.droparrow');
    arrow?.classList.toggle('icon-button-arrow-up', dropped);
    arrow?.classList.toggle('icon-button-arrow-down', !dropped);
    menu.style.display = dropped ? '' : 'none';

    // The site adds these as it first opens a menu: its place under the button, and its cross
    menu.style.top ||= `${button.offsetTop + button.offsetHeight}px`;
    if (!menu.querySelector('.dd-close')) {
      const cross = document.createElement('li');
      cross.className = 'dd-close';
      cross.textContent = button.textContent;
      menu.prepend(cross);
    }
  };
  page.addEventListener('click', onClick);

  return () => page.removeEventListener('click', onClick);
};

// Answers a story's fetches of the site's pages from captured markup, for the story's life: each key is a page's
// address (a path, or a whole URL), matched without its query unless the key has one; null is a page that never
// answers, an Error one that can't be fetched. Every other request goes on as usual (Storybook's own, hot reload's).
// Returns the put-back, for `eachRun`: it also fails the requests never answered, as the browser does a page's when it's
// left, so an import waiting on one doesn't hold up the next run's
export const answerFetches = (pages: Record<string, string | Error | null>): (() => void) => {
  const fetchBefore = window.fetch;
  const unanswered: ((reason: Error) => void)[] = [];
  const pageFor = (input: RequestInfo | URL): string | Error | null | undefined => {
    const url = new URL(input instanceof Request ? input.url : String(input), 'https://www.trueachievements.com');
    return Object.entries(pages).find(([address]) => {
      const key = new URL(address, 'https://www.trueachievements.com');
      return key.pathname === url.pathname && (!key.search || key.search === url.search);
    })?.[1];
  };

  window.fetch = (input, init) => {
    const page = pageFor(input);

    if (page === null) {
      return new Promise<Response>((_answer, fail) => unanswered.push(fail));
    }
    if (page instanceof Error) {
      return Promise.reject(page);
    }

    return page === undefined
      ? fetchBefore(input, init)
      : Promise.resolve(new Response(page, { status: 200, headers: { 'Content-Type': 'text/html' } }));
  };

  return () => {
    window.fetch = fetchBefore;
    unanswered.forEach((fail) => fail(new TypeError('Failed to fetch')));
  };
};
