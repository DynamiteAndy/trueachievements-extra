import { setSettings, useFakeTimers } from '@ta-x-test';

import { blockedFetch, challengeRetryMs, fetchOk, fetchSignedOut } from './fetch-ok';
import { tabFetchPrefix } from './tab-fetch';

// Cloudflare's "Just a moment…" answer to a request it doubts
const challenge = (): Response => new Response('', { status: 403, headers: { 'cf-mitigated': 'challenge' } });

describe('fetchOk when Cloudflare checks the request', () => {
  const url = 'https://www.trueachievements.com/gamer/Gamertag/wishlist?sale=1';

  beforeEach(() => {
    useFakeTimers();
    blockedFetch.value = null;
  });

  // The request's outcome once the retry's wait has passed
  const settle = async (request: Promise<Response>): Promise<Response> => {
    const caught = request.catch((error: unknown) => error as Response);
    await vi.advanceTimersByTimeAsync(challengeRetryMs);
    return caught;
  };

  test('should ask again after a moment, giving back the page the second answer brings', async () => {
    const page = new Response('<p>page</p>', { status: 200 });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(challenge()).mockResolvedValueOnce(page);

    const request = fetchOk(url);
    expect(fetchSpy).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(challengeRetryMs - 1);
    expect(fetchSpy).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    expect(await request).toBe(page);
    expect(blockedFetch.value).toBeNull();
  });

  test("should throw any other 403 at once, as it isn't the check", async () => {
    const forbidden = new Response('', { status: 403 });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(forbidden);

    await expect(fetchOk(url)).rejects.toBe(forbidden);
    expect(fetchSpy).toHaveBeenCalledOnce();
  });

  test('should tell the user and throw the challenge when asking again is checked too, the fallback off', async () => {
    setSettings({ 'allPages.fallbacks.backgroundTab': false });
    const second = challenge();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(challenge()).mockResolvedValueOnce(second);

    expect(await settle(fetchOk(url))).toBe(second);
    expect(GM_openInTab).not.toHaveBeenCalled();
    expect(blockedFetch.value).toEqual({ url, triedTab: false });
  });

  describe('with the background tab fallback on', () => {
    beforeEach(() => {
      setSettings({ 'allPages.fallbacks.backgroundTab': true });
      vi.spyOn(globalThis, 'fetch').mockImplementation(async () => challenge());
    });

    // The id the background tab's wait is stored under
    const id = '00000000-0000-4000-8000-000000000001';

    beforeEach(() => {
      vi.spyOn(crypto, 'randomUUID').mockReturnValue(id);
    });

    const tab = (): Tampermonkey.OpenTabObject => {
      const opened: Tampermonkey.OpenTabObject = { close: vi.fn(), closed: false, onclose: undefined };
      vi.mocked(GM_openInTab).mockReturnValue(opened);
      return opened;
    };

    test('should give back the page the background tab hands back', async () => {
      tab();
      const request = fetchOk(url);
      await vi.advanceTimersByTimeAsync(challengeRetryMs);

      GM_setValue(`${tabFetchPrefix}${id}`, JSON.stringify({ at: Date.now(), html: '<p>page</p>' }));
      const response = await request;

      expect(response.status).toBe(200);
      expect(await response.text()).toBe('<p>page</p>');
      expect(blockedFetch.value).toBeNull();
    });

    test('should tell the user and throw the challenge when the tab fails too', async () => {
      const opened = tab();
      const request = settle(fetchOk(url));
      await vi.advanceTimersByTimeAsync(challengeRetryMs);

      opened.onclose?.();

      expect((await request).status).toBe(403);
      expect(blockedFetch.value).toEqual({ url, triedTab: true });
    });

    test("should open no tab for a request that isn't a GET, as a tab can only load an address", async () => {
      const request = settle(fetchOk(url, { method: 'POST' }));

      expect((await request).status).toBe(403);
      expect(GM_openInTab).not.toHaveBeenCalled();
      expect(blockedFetch.value).toEqual({ url, triedTab: false });
    });

    test('should ask again signed out too, but open no tab nor tell the user, as it can still be asked for signed in', async () => {
      expect((await settle(fetchSignedOut(url))).status).toBe(403);
      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
      expect(GM_openInTab).not.toHaveBeenCalled();
      expect(blockedFetch.value).toBeNull();
    });
  });
});

describe('fetchSignedOut', () => {
  test("should ask without the account's cookies, giving back the answer whatever its status", async () => {
    const response = new Response(null, { status: 404 });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response);

    expect(await fetchSignedOut('https://example.com')).toBe(response);
    expect(fetchSpy).toHaveBeenCalledExactlyOnceWith('https://example.com', { credentials: 'omit' });
  });
});

describe('fetchOk', () => {
  const url = 'https://example.com';

  test('should leave the request to fetch when given no options', async () => {
    const response = new Response(null, { status: 200 });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response);

    expect(await fetchOk(url)).toBe(response);
    expect(fetchSpy).toHaveBeenCalledExactlyOnceWith(url, undefined);
  });

  test("should send the caller's options as they are", async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, { status: 204 }));
    const headers = new Headers({ 'x-a': '1' });

    const options = { method: 'HEAD', headers };

    await fetchOk(url, options);

    // The caller's own options, not just equal ones (an equality check can't tell two Headers apart)
    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(fetchSpy.mock.calls[0][1]).toBe(options);
  });

  test.each([300, 400, 500])('should throw the response for a %s status', async (status) => {
    const response = new Response(null, { status });
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response);

    await expect(fetchOk(url)).rejects.toBe(response);
  });

  test('should throw the response for a status under 200', async () => {
    // A Response can't be made with a status under 200, so it's read through a stand-in
    const response = new Response(null, { status: 200 });
    Object.defineProperty(response, 'status', { value: 199 });
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response);

    await expect(fetchOk(url)).rejects.toBe(response);
  });
});
