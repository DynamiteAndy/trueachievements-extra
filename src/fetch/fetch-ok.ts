import { signal } from '@preact/signals';
import { settings } from '@ta-x-storage';

import { fetchInTab } from './tab-fetch';

// A page Cloudflare's check kept from us however it was asked for, so the feature that wanted it can't show it:
// all-pages' fallbacks tells the user, with a link to open it themselves. `triedTab` when a background tab failed too
export interface BlockedFetch {
  url: string;
  triedTab: boolean;
}

// The latest blocked page, a new object each time, so the same page blocked twice tells the user twice
export const blockedFetch = signal<BlockedFetch | null>(null);

// Cloudflare's "Just a moment…" check, which answers a request it doubts with a 403 marked as a challenge
export const isChallenged = (response: Response): boolean =>
  response.status === 403 && response.headers.get('cf-mitigated') === 'challenge';

// How long to wait before asking again, as the check often lets the next request through
export const challengeRetryMs = 1000;

// Fetch a URL, and if challenged, wait and fetch again
export const fetchAskingAgain = async (url: string, options?: RequestInit): Promise<Response> => {
  let response = await fetch(url, options);
  if (isChallenged(response)) {
    await new Promise((resolve) => setTimeout(resolve, challengeRetryMs));
    response = await fetch(url, options);
  }
  return response;
};

// A page as someone signed out gets it, so nothing saved to the account changes it: a game's achievements page leaves
// out its DLC when that's the choice saved, at its plain address too. Given back whatever its status, with none of
// fetchOk's fallbacks (a background tab is signed in), as the caller can still ask signed in
export const fetchSignedOut = (url: string): Promise<Response> => fetchAskingAgain(url, { credentials: 'omit' });

// A background tab can load a page only by its address, so only a plain GET can be fetched that way
const isPlainGet = (options?: RequestInit): boolean => (options?.method ?? 'GET').toUpperCase() === 'GET';

// The page a challenged request asked for, from a background tab when the setting allows it and it's a GET; otherwise
// (or if that fails) the user is told and the challenge is thrown as any failed status is
const fallBack = async (url: string, options: RequestInit | undefined, challenge: Response): Promise<Response> => {
  const useTab = settings.allPages.fallbacks.backgroundTab.value && isPlainGet(options);

  if (useTab) {
    try {
      return new Response(await fetchInTab(url), { status: 200, headers: { 'Content-Type': 'text/html' } });
    } catch {
      // Told below, as when no tab is tried
    }
  }

  blockedFetch.value = { url: new URL(url, location.href).href, triedTab: useTab };
  throw challenge;
};

// A fetch of a page we expect to load: it throws the response when its status isn't 2xx, so a 404 or 403
// is an error to catch rather than a page to read. A request Cloudflare's check stops is asked again once, then falls
// back (fallBack)
export const fetchOk = async (url: string, options?: RequestInit): Promise<Response> => {
  const response = await fetchAskingAgain(url, options);

  if (isChallenged(response)) {
    return fallBack(url, options, response);
  }

  if (response.status < 200 || response.status >= 300) {
    throw response;
  }

  return response;
};
