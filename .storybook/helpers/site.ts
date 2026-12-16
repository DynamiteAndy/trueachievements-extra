// A captured page's markup (a test/html fixture read with ?raw) for a story to render: the inside of `.main` (the page's
// columns), or of another part. Its images load from the site through Storybook's server (main.ts)
export const siteMarkup = (html: string, part = '.main'): string =>
  new DOMParser().parseFromString(html, 'text/html').querySelector(part)?.innerHTML ?? '';

// A child component's piece of its parent's captured page, rather than a capture of its own: the inside of `part` (as
// siteMarkup) with only the first element matching `only` and the elements around it, from `part` down, so the site's
// CSS for where it sits still applies. Everything else beside them goes. A piece the capture didn't keep throws: add it
// to the page's keep list and capture the page again (capture.md)
export const sitePiece = (html: string, only: string, part = '.main'): string => {
  const root = new DOMParser().parseFromString(html, 'text/html').querySelector(part);
  const piece = root?.querySelector(only);

  if (!root || !piece) {
    throw new Error(`The captured page has no ${part} ${only}: keep it and capture the page again (capture.md)`);
  }
  for (let at: Element = piece; at !== root && at.parentElement; at = at.parentElement) {
    [...at.parentElement.childNodes].filter((node) => node !== at).forEach((node) => node.remove());
  }
  return root.innerHTML;
};

// Answers a story's fetches of the site's pages from captured markup, for the story's life: each key is a page's
// address (a path, or a whole URL), matched without its query unless the key has one. Every other request goes on as
// usual (Storybook's own, hot reload's). Returns the put-back, for a `beforeEach` to return
export const answerFetches = (pages: Record<string, string>): (() => void) => {
  const fetchBefore = window.fetch;
  const pageFor = (input: RequestInfo | URL): string | undefined => {
    const url = new URL(input instanceof Request ? input.url : String(input), 'https://www.trueachievements.com');
    return Object.entries(pages).find(([address]) => {
      const key = new URL(address, 'https://www.trueachievements.com');
      return key.pathname === url.pathname && (!key.search || key.search === url.search);
    })?.[1];
  };

  window.fetch = (input, init) => {
    const page = pageFor(input);

    return page === undefined
      ? fetchBefore(input, init)
      : Promise.resolve(new Response(page, { status: 200, headers: { 'Content-Type': 'text/html' } }));
  };

  return () => {
    window.fetch = fetchBefore;
  };
};
