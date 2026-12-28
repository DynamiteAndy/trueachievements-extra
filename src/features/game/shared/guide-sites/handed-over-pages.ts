import { durationMs, logger } from '@ta-x-lib';
import { parseStoredJson, reloadIfLeftWaiting, type IndexedDbService } from '@ta-x-storage';

// What's read from a guide site's page (guides, a review) is handed over through a Tampermonkey value, the only storage
// our script shares across sites: IndexedDB belongs to each site, so the guide site can't write to TrueAchievements'
// one. The next TrueAchievements page moves the value into IndexedDB and deletes it, so Tampermonkey storage doesn't
// keep filling.

// A page's content is kept under its address, without any query or hash and always ending in a slash, so the link the
// user saved and the page they visited match however each was written. Its site's bare domain and http become
// https://www., where the guide sites redirect them (PlaystationTrophies and Gamertag Nation do): the page hands its
// content over from where it landed, so a link saved without them would otherwise wait for good
export const pageKey = (url: string): string => {
  const { hostname, pathname } = new URL(url);
  const host = hostname.split('.').length === 2 ? `www.${hostname}` : hostname;

  return `https://${host}${pathname.endsWith('/') ? pathname : `${pathname}/`}`;
};

// How long an import waits before it gives up and closes the site's tab: long enough for a bot check the user is
// answering
export const giveUpImportAfter = durationMs({ value: 2, period: 'minutes' });

// Marks the address of a tab an import opened, so our script there knows the tab isn't the user's own. In the fragment,
// which never reaches the site and is kept over its redirects. With the time it was opened: the user can open the same
// address later (from the history, or reopening the tab), and that tab is theirs
const importTabMarker = '#ta-x-import=';
const importTabMarked = new RegExp(`${importTabMarker}(\\d+)$`);

// The address an import opens a page at
export const importTabUrl = (url: string): string => {
  const marked = new URL(url);
  marked.hash = `${importTabMarker}${Date.now()}`;

  return marked.href;
};

// On the guide site: the page's address without an import's marker, which would otherwise be saved with what's read from
// the page (a guide with no link of its own links to its page)
export const readPageUrl = (): string => window.location.href.replace(importTabMarked, '');

// How long an import's tab stays once its page is handed over: the page importing it closes it well before
export const handedOverTabStays = durationMs({ value: 5, period: 'seconds' });

// On the guide site: closes the tab after a while if an import opened it. The importing page closes it too, but may have
// been left by then, and closing it on the way out would lose an import the tab can still finish
export const closeImportTab = (after: number): void => {
  const openedAt = importTabMarked.exec(window.location.hash)?.[1];

  if (openedAt && Date.now() - Number(openedAt) < giveUpImportAfter) {
    setTimeout(() => window.close(), after);
  }
};

interface HandedOverPagesOptions<T> {
  // The Tampermonkey keys' prefix, e.g. importedGuides:
  prefix: string;
  store: IndexedDbService<T>;
  // Whether a handed-over value can be stored: one that can't never will be, so it's dropped
  isValid: (value: unknown) => value is T;
  // For the warnings: what a valid value is (a list of guides), what's handed over (guides), and the logger's area
  expected: string;
  noun: string;
  logArea: string;
}

export interface HandedOverPages<T> {
  // On the guide site: hand the page's content over to TrueAchievements, then close the tab if an import opened it
  handOver: (url: string, value: T) => void;
  // On TrueAchievements: move every page's handed-over content into IndexedDB
  takeAll: () => Promise<void>;
  // The content read from a page when the user last visited it, or null if they haven't
  get: (url: string) => Promise<T | null>;
  // Opens the page in a background tab, where our script reads it (the user's browser passes the site's check like any
  // visit), then stores what it hands over and closes the tab. Resolves once that's stored, or once the tab is closed
  // before it arrives (by the user), without it, or once `signal` gives up waiting, which closes the tab. A page left
  // meanwhile and returned to with Back loads again, as it can't tell whether the content arrived
  importFrom: (url: string, signal?: AbortSignal) => Promise<void>;
  // Forgets one page's content, however its address was written
  forget: (url: string) => Promise<void>;
}

export const handedOverPages = <T>({
  prefix,
  store,
  isValid,
  expected,
  noun,
  logArea
}: HandedOverPagesOptions<T>): HandedOverPages<T> => {
  const handOverKey = (url: string): string => `${prefix}${pageKey(url)}`;

  // Moves a page's handed-over content, if there is any, into IndexedDB. A value that isn't valid can never be stored,
  // so it's dropped, or it would fail on every page; one that fails to store waits for a later page
  const take = async (key: string): Promise<void> => {
    const value: unknown = GM_getValue(key, '');

    if (value === '') {
      return;
    }

    const parsed = parseStoredJson(key, value);

    if (!isValid(parsed)) {
      logger.warn(logArea, `"${key}" isn't ${expected}, so it's dropped`);
      GM_deleteValue(key);
      return;
    }

    await store.set(key.slice(prefix.length), parsed);
    GM_deleteValue(key);
  };

  return {
    handOver: (url, value) => {
      GM_setValue(handOverKey(url), JSON.stringify(value));
      closeImportTab(handedOverTabStays);
    },

    takeAll: async () => {
      for (const key of GM_listValues().filter((name) => name.startsWith(prefix))) {
        await take(key);
      }
    },

    get: async (url) => {
      await take(handOverKey(url));

      return store.get(pageKey(url));
    },

    importFrom: (url, signal) =>
      new Promise((resolve) => {
        const key = handOverKey(url);
        // The hand-over is missed while the page is left, and the values it reads on its return are the old ones
        const stopWaiting = reloadIfLeftWaiting();
        const done = (): void => {
          stopWaiting();
          resolve();
        };
        const tab = GM_openInTab(importTabUrl(url), { active: false, insert: true, setParent: true });
        // Storing it failing (IndexedDB) still ends the import, or the row stayed "Importing…" and the tab open; the
        // handed-over value stays where it is, for the maintenance task to take on a later page
        const finish = async (): Promise<void> => {
          try {
            await take(key);
          } catch (error) {
            logger.warn(logArea, `the handed-over ${noun} couldn't be stored`, error);
          } finally {
            done();
            tab.close();
          }
        };
        const listenerId = GM_addValueChangeListener(key, (_name, _oldValue, newValue) => {
          if (!newValue) {
            return;
          }

          GM_removeValueChangeListener(listenerId);
          void finish();
        });

        tab.onclose = () => {
          GM_removeValueChangeListener(listenerId);
          done();
        };

        signal?.addEventListener(
          'abort',
          () => {
            GM_removeValueChangeListener(listenerId);
            done();
            tab.close();
          },
          { once: true }
        );
      }),

    forget: (url) => store.delete(pageKey(url))
  };
};
