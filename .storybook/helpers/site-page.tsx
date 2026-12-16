import { useLayoutEffect, useMemo } from 'preact/hooks';

import type { ComponentChildren } from 'preact';

import { madeByUs, siteCssAttribute } from '../../src/dev/capture/capture';
import { siteCssBodyClass } from '../../src/dev/capture/site-css';

// Marks the site's sheets main.ts links, which a story on a captured page turns off
export const siteSheetAttribute = 'data-ta-x-site-sheet';

// What a captured page (a test/html fixture read with ?raw) holds of the live page's looks: the site's CSS capture mode
// kept for it (both themes), the <body> classes that CSS was read with, and its `div.page`'s attributes
interface CapturedLooks {
  css: string;
  bodyClass: string[];
  page: Record<string, string>;
}

const looksOf = (html: string): CapturedLooks | undefined => {
  const captured = new DOMParser().parseFromString(html, 'text/html');
  const css = captured.querySelector(`style[${siteCssAttribute}]`)?.textContent;

  if (css === undefined || css === null) {
    return undefined;
  }
  const page = captured.querySelector('div.page');

  return {
    css,
    bodyClass: siteCssBodyClass(css),
    // Only attributes with a real name: the site's achievement page writes `data-pt="achievement""`, which browsers
    // read as an attribute named `"` (on the live page too), and that isn't a name a component can be given
    page: Object.fromEntries(
      [...(page?.attributes ?? [])]
        .filter(({ name }) => /^[a-z][\w-]*$/i.test(name))
        .map(({ name, value }) => [name, value])
    )
  };
};

// The captured looks the page has on: the linked sheets off, the captured CSS in and the <body> classes on, the last
// story's taken off first
let worn: CapturedLooks | undefined;

// The captured CSS goes first in <head>, before our stylesheet, as the site's sheets come before ours live: where a
// rule of ours and one of the site's weigh the same (hiding the site's progress bar under our link), ours wins
const siteCss = document.createElement('style');
siteCss.setAttribute(siteCssAttribute, '');

const wear = (looks: CapturedLooks | undefined): void => {
  if (worn === looks) {
    return;
  }
  document.body.classList.remove(...(worn?.bodyClass ?? []));
  document.body.classList.add(...(looks?.bodyClass ?? []));
  document.querySelectorAll<HTMLLinkElement>(`link[${siteSheetAttribute}]`).forEach((link) => {
    link.disabled = looks !== undefined;
  });
  if (looks) {
    siteCss.textContent = looks.css;
    document.head.prepend(siteCss);
  } else {
    siteCss.remove();
  }
  worn = looks;
};

// Whether `element` is in one of our components, rather than the site's markup around it
const inOurs = (element: Element): boolean => {
  for (let at: Element | null = element; at; at = at.parentElement) {
    if (madeByUs(at)) {
      return true;
    }
  }
  return false;
};

// On a captured page the site's own links (Share, To Do, Request help, the forums) go nowhere: a click on one would
// leave the story for the live site. Our components' links work as they do live
const stayOnStory = (event: MouseEvent): void => {
  const link = (event.target as Element | null)?.closest?.('a[href]');
  if (link && !inOurs(link)) {
    event.preventDefault();
  }
};

// The site's page wrapper, with the theme from the toolbar ("normal" is light). For a story whose `sitePage` parameter
// names a captured page with its site CSS, the page as captured: that CSS in place of the linked sheets (which hold
// every page type's rules, and none of the page's own <style>), its <body> classes and its wrapper's attributes, so
// the story looks like the live page in both themes, with the site's own links going nowhere. Others keep the linked
// sheets
export const SitePage = ({
  html,
  theme,
  children
}: {
  html?: string;
  theme: 'normal' | 'dark';
  children: ComponentChildren;
}) => {
  // Put on while rendering, before the story's own layout effects run (a parent's run after its children's), as a
  // feature mounting in one may read what the CSS does. Taken off when the story goes, unless the next one put its own on
  const looks = useMemo(() => {
    const captured = html === undefined ? undefined : looksOf(html);
    wear(captured);
    return captured;
  }, [html]);
  useLayoutEffect(
    () => () => {
      if (worn === looks) {
        wear(undefined);
      }
    },
    [looks]
  );

  if (html !== undefined && !looks) {
    throw new Error("The story's sitePage has no site CSS: capture it again in capture mode (capture.md)");
  }

  return looks ? (
    <div {...looks.page} data-theme={theme} onClickCapture={stayOnStory} onAuxClickCapture={stayOnStory}>
      {children}
    </div>
  ) : (
    <div class="page g-li" data-theme={theme}>
      {children}
    </div>
  );
};
