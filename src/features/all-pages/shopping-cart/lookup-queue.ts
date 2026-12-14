import { durationMs, logger } from '@ta-x-lib';

// The basket's requests to the site, kept as few and as gentle as they can be: one at a time across every tab, at least
// a second apart, never asked again by themselves, and all stopped once one fails or the site says to slow down

// Held by the tab making a request. The browser lets it go if that tab closes
const lockName = 'ta-x:shopping-cart';
// When the last request finished, and when one last failed. In the site's localStorage, which every tab reads afresh
export const lastRequestKey = 'ta-x:shopping-cart:last-request';
export const stoppedKey = 'ta-x:shopping-cart:stopped';

const betweenRequestsMs = durationMs({ value: 1, period: 'seconds' });
// How long nothing is asked after a failure
const stoppedForMs = durationMs({ value: 1, period: 'minutes' });
// A request that never finishes would hold every tab's up
const requestTimeoutMs = durationMs({ value: 30, period: 'seconds' });
// How soon after the page starts to be left a failure is put down to that. Firefox cuts requests short at once
const cutShortWithinMs = durationMs({ value: 1, period: 'seconds' });

// localStorage throws when the browser blocks the site's data
const readTime = (key: string): number => {
  try {
    return Number(localStorage.getItem(key));
  } catch {
    return 0;
  }
};

// This tab's own record, for when localStorage can't hold it
const noted = new Map<string, number>();
const lastTime = (key: string): number => Math.max(readTime(key), noted.get(key) ?? 0);
const noteTime = (key: string): void => {
  noted.set(key, Date.now());
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {
    // This tab still keeps to it
  }
};

// Whether a request that just failed was cut short by leaving the page, which says nothing about the site. Firefox fails it
// just after beforeunload, well before pagehide when the next page is slow to come. Chrome fails it after pagehide. The
// page may stay after beforeunload (a download, or a "Leave site?" turned down), so that one only counts for a moment.
// Followed only while a request is out, as Firefox may not keep a page for Back that listens for beforeunload
const watchForLeaving = (): { cutShort: () => boolean; stop: () => void } => {
  const watching = new AbortController();
  const { signal } = watching;
  let leavingAt = -Infinity;
  let left = false;

  window.addEventListener('beforeunload', () => (leavingAt = Date.now()), { signal });
  window.addEventListener('pagehide', () => (left = true), { signal });

  return {
    cutShort: () => left || Date.now() - leavingAt < cutShortWithinMs,
    stop: () => watching.abort()
  };
};

export const forgetRequests = (): void => noted.clear();

// Anything queued before a failure is given up with it, and so is anything asked soon after. A failure still to come was
// noted before the computer's clock was put back, and would stop every lookup until the clock caught up
const isStopped = (queuedAt: number): boolean => {
  const stoppedAt = lastTime(stoppedKey);
  const now = Date.now();

  return stoppedAt <= now && (stoppedAt >= queuedAt || now - stoppedAt < stoppedForMs);
};

// Limited to the gap itself, should the computer's clock have been put back
const untilNextRequestMs = (): number =>
  Math.min(Math.max(lastTime(lastRequestKey) + betweenRequestsMs - Date.now(), 0), betweenRequestsMs);

// Waits out the gap after the last request. Before each request, once its turn has come
export const gapPassed = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, untilNextRequestMs()));

// Asks for something and reads its answer. `read` throws for an answer that isn't what was asked for
export type Ask = <T>(url: string, options: RequestInit, read: (body: string) => T) => Promise<T>;

const ask: Ask = async (url, options, read) => {
  const leaving = watchForLeaving();

  try {
    // Not fetchOk, which asks again when Cloudflare's check stops it
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(requestTimeoutMs) });

    if (!response.ok) {
      throw new Error(`${url} answered ${response.status}`);
    }

    return read(await response.text());
  } catch (error) {
    if (leaving.cutShort()) {
      // Only this tab's other lookups are given up, as its page is going
      noted.set(stoppedKey, Date.now());
      throw error;
    }

    noteTime(stoppedKey);
    logger.warn('ShoppingCart', 'A lookup failed, so no more are made for a minute', error);
    throw error;
  } finally {
    leaving.stop();
    noteTime(lastRequestKey);
  }
};

// Runs `work` once every request queued before it, in any tab, has finished. It may ask once
export const inTurn = async <T>(work: (ask: Ask) => Promise<T>): Promise<T> => {
  const queuedAt = Date.now();

  return navigator.locks.request(lockName, async () =>
    work((...request) => {
      if (isStopped(queuedAt)) {
        throw new Error('Not asked, as a lookup failed just before');
      }

      return ask(...request);
    })
  );
};
