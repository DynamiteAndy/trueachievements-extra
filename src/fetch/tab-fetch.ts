import { parseStoredJson } from '@ta-x-storage';

// A TrueAchievements page Cloudflare's check stops our fetch of is loaded in a background tab instead: the browser
// passes the check there like any visit, and our script in that tab hands the page's markup back through a
// Tampermonkey value (shared by every tab), keyed by an id the tab's address carries in its fragment. The value is
// written before the tab opens, so the tab knows it was opened for this and starts no feature, and is deleted once the
// page is back or the wait ends. The fragment never reaches the server and is kept over redirects, and a tab the user
// opens or reloads at the same address has none, so it runs as a normal page.

export const tabFetchPrefix = 'ta-x:tab-fetch:';

// When the wait began, and the page's markup once the tab hands it back
interface TabFetch {
  at: number;
  html?: string;
}

// How long a tab gets to pass the check and load: a check that needs a click never passes in a tab nobody sees
export const tabFetchTimeoutMs = 60_000;

const absolute = (url: string): string => new URL(url, location.href).href;

// The fragment's name, as `#ta-x-fetch=<id>`
const markerName = 'ta-x-fetch';

// The value this tab was opened to hand its page back under, from its address's marker
const markedKey = (): string | null => {
  const id = new URLSearchParams(location.hash.slice(1)).get(markerName);
  return id ? `${tabFetchPrefix}${id}` : null;
};

const read = (key: string): TabFetch | null => {
  const value = parseStoredJson(key, GM_getValue(key, ''));

  return typeof value === 'object' && value !== null && typeof (value as TabFetch).at === 'number'
    ? (value as TabFetch)
    : null;
};

// Cloudflare's "Just a moment…" page, which reloads into the page asked for once the check passes
export const isChallengePage = (page: Document): boolean => page.getElementById('challenge-error-text') !== null;

// Each page being waited for, so features asking for the same one at once share its tab
const waiting = new Map<string, Promise<string>>();

// The markup of `url`, loaded in a background tab. Rejects when the tab gives up, or is closed first: by the user, or by
// this page being left, if Back returns to it
export const fetchInTab = (url: string): Promise<string> => {
  const page = absolute(url);
  const already = waiting.get(page);

  if (already) {
    return already;
  }

  const loading = new Promise<string>((resolve, reject) => {
    const id = crypto.randomUUID();
    const key = `${tabFetchPrefix}${id}`;
    const marked = new URL(page);
    marked.hash = `${markerName}=${id}`;

    GM_setValue(key, JSON.stringify({ at: Date.now() } satisfies TabFetch));
    const tab = GM_openInTab(marked.href, { active: false, insert: true, setParent: true });
    let timer: ReturnType<typeof setTimeout> | undefined;

    // Only this page can close the tab, so it does on the way out. Tampermonkey drops a close made then unless a value is
    // written just before it. The value isn't deleted, or a tab slow to close would run as a normal page:
    // sweepTabFetches does that
    const closeOnLeaving = (): void => {
      GM_setValue(key, JSON.stringify({ at: Date.now() } satisfies TabFetch));
      tab.close();
    };

    const finish = (html: string | undefined): void => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', closeOnLeaving);
      GM_removeValueChangeListener(listenerId);
      GM_deleteValue(key);
      waiting.delete(page);
      tab.onclose = undefined;
      tab.close();

      if (html === undefined) {
        reject(new Error(`the background tab didn't hand ${url} back`));
      } else {
        resolve(html);
      }
    };

    const listenerId = GM_addValueChangeListener(key, () => {
      const html = read(key)?.html;
      if (html !== undefined) {
        finish(html);
      }
    });

    tab.onclose = () => finish(undefined);
    window.addEventListener('pagehide', closeOnLeaving);
    timer = setTimeout(() => finish(undefined), tabFetchTimeoutMs);
  });

  waiting.set(page, loading);
  return loading;
};

// Whether this tab was opened by fetchInTab, to hand its page back: its address is marked and its wait still stored
export const isTabFetch = (): boolean => {
  const key = markedKey();
  return key !== null && read(key) !== null;
};

// In a tab fetchInTab opened: hands the page back once it's parsed, unless it's Cloudflare's check, which hands it back
// from the page it reloads into
export const handTabFetchBack = (): void => {
  const handBack = (): void => {
    const key = markedKey();
    const waited = key === null ? null : read(key);

    if (isChallengePage(document) || key === null || waited === null) {
      return;
    }

    GM_setValue(key, JSON.stringify({ ...waited, html: document.documentElement.outerHTML } satisfies TabFetch));
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', handBack, { once: true });
  } else {
    handBack();
  }
};

// Deletes the values of waits whose page was closed or left, which nothing else would delete. Only waits well past their
// time, so a tab still waiting keeps its own
export const sweepTabFetches = (): void => {
  for (const key of GM_listValues().filter((name) => name.startsWith(tabFetchPrefix))) {
    const waited = read(key);

    if (waited === null || Date.now() - waited.at > tabFetchTimeoutMs * 2) {
      GM_deleteValue(key);
    }
  }
};
