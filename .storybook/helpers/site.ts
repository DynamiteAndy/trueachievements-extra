// A captured page's markup (a test/html fixture read with ?raw) for a story to render: the inside of `.main` (the page's
// columns), or of another part. Its images load from the site through Storybook's server (main.ts)
export const siteMarkup = (html: string, part = '.main'): string =>
  new DOMParser().parseFromString(html, 'text/html').querySelector(part)?.innerHTML ?? '';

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
