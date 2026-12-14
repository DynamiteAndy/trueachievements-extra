import { stubPageFetch } from '@ta-x-test';

const url = 'https://www.trueachievements.com/ajaxfunctions.aspx/GameCollection_UpdateGame';
const body = JSON.stringify({ GameCollection_Data: { Field: 'RemoveGame', GameID: '1234' } });
const swapGameId = { url: 'GameCollection_UpdateGame', find: '"GameID":"1234"', replace: '"GameID":"999999999"' };

// Where the stubbed fetch says each request ended up, after a redirect
const landed = 'https://www.trueachievements.com/game/Area-86/achievements?redirected';

// The module wraps fetch as it loads, so each spec loads it afresh over a stubbed fetch answering with `reply` (put
// back, wrapper and all, when the test ends), with the httpIntercept it uses
const load = async (reply: string | null = null) => {
  vi.resetModules();
  const fetchSpy = stubPageFetch(async (..._args: Parameters<typeof fetch>) =>
    Object.defineProperties(new Response(reply, { status: 200, statusText: 'OK' }), {
      url: { value: landed },
      redirected: { value: true }
    })
  );
  const module = await import('./rewrite');
  const { httpIntercept } = await import('@ta-x-fetch');
  return { ...module, fetchSpy, httpIntercept };
};

// The request the wrapped fetch sent on
const sent = (fetchSpy: ReturnType<typeof stubPageFetch>): Request => {
  const [input] = fetchSpy.mock.calls[0] as [Request];
  return input;
};

describe('rewrite', () => {
  test('should send the changed body when a rule matches the URL, and log the change', async () => {
    const loaded = await load();
    const { logger } = await import('@ta-x-lib');
    const infoSpy = vi.spyOn(logger, 'info').mockImplementation(() => {});
    sessionStorage.setItem(loaded.requestsKey, JSON.stringify([swapGameId]));

    await fetch(url, { method: 'POST', body });

    expect(loaded.fetchSpy).toHaveBeenCalledOnce();
    expect(sent(loaded.fetchSpy).method).toBe('POST');
    expect(await sent(loaded.fetchSpy).text()).toBe(body.replace('1234', '999999999'));
    expect(infoSpy).toHaveBeenCalledExactlyOnceWith('rewrite', `changed the body sent to ${url}`, {
      from: body,
      to: body.replace('1234', '999999999')
    });
  });

  test('should stop listening once the request has gone, giving the page its own fetch back', async () => {
    const loaded = await load();
    sessionStorage.setItem(loaded.requestsKey, JSON.stringify([swapGameId]));

    await fetch(url, { method: 'POST', body });

    expect(loaded.httpIntercept.intercepting).toBe(false);
  });

  test('should change each body once when two requests go out together, and stop listening after both', async () => {
    const loaded = await load();
    vi.spyOn((await import('@ta-x-lib')).logger, 'info').mockImplementation(() => {});
    // A replacement that holds what it finds, so a body changed twice shows
    sessionStorage.setItem(
      loaded.requestsKey,
      JSON.stringify([{ url: 'GameCollection_UpdateGame', find: 'sent', replace: 'sent!' }])
    );

    // The script's own fetch, held before the first request: in specs httpIntercept patches the same globalThis.fetch,
    // which the userscript's sandbox keeps apart from the page's
    const scriptFetch = globalThis.fetch;
    await Promise.all([
      scriptFetch(url, { method: 'POST', body: 'sent' }),
      scriptFetch(url, { method: 'POST', body: 'sent' })
    ]);

    const bodies = await Promise.all(loaded.fetchSpy.mock.calls.map(([input]) => (input as Request).text()));
    expect(bodies).toEqual(['sent!', 'sent!']);
    expect(loaded.httpIntercept.intercepting).toBe(false);
  });

  test("should send the caller's options as they are when no rule is set", async () => {
    const loaded = await load();
    const options = { method: 'POST', body };

    await fetch(url, options);

    expect(loaded.fetchSpy).toHaveBeenCalledExactlyOnceWith(url, options);
  });

  test("should leave the body of a request whose URL the rule doesn't name", async () => {
    const loaded = await load();
    sessionStorage.setItem(loaded.requestsKey, JSON.stringify([swapGameId]));
    const other = '/ajaxfunctions.aspx/GameCollection_EditOptions';

    await fetch(new URL(other, location.href), { method: 'POST', body });

    expect(await sent(loaded.fetchSpy).text()).toBe(body);
  });

  test('should send a request without a body as it is', async () => {
    const loaded = await load();
    sessionStorage.setItem(loaded.requestsKey, JSON.stringify([swapGameId]));

    await fetch(url);

    expect(sent(loaded.fetchSpy).body).toBeNull();
  });

  describe('responses', () => {
    const page = 'https://www.trueachievements.com/game/Area-86/achievements';
    const twin = { url: '/game/Area-86/achievements', find: '>First Steps<', replace: '>Inside the Converter<' };

    test('should give the script the changed body when a rule matches the URL, keeping its status, and log it', async () => {
      const loaded = await load('<a>First Steps</a>');
      const { logger } = await import('@ta-x-lib');
      const infoSpy = vi.spyOn(logger, 'info').mockImplementation(() => {});
      sessionStorage.setItem(loaded.responsesKey, JSON.stringify([twin]));

      const res = await fetch(page);

      expect(await res.text()).toBe('<a>Inside the Converter</a>');
      expect([res.status, res.statusText]).toEqual([200, 'OK']);
      expect(infoSpy).toHaveBeenCalledExactlyOnceWith('rewrite', `changed the body received from ${page}`);
      expect(loaded.httpIntercept.intercepting).toBe(false);
    });

    test('should keep the address the changed page was fetched from, after its redirect', async () => {
      const loaded = await load('<a>First Steps</a>');
      vi.spyOn((await import('@ta-x-lib')).logger, 'info').mockImplementation(() => {});
      sessionStorage.setItem(loaded.responsesKey, JSON.stringify([twin]));

      const res = await fetch(page);

      expect(await res.text()).toBe('<a>Inside the Converter</a>');
      expect([res.url, res.redirected]).toEqual([landed, true]);
    });

    test("should answer with Cloudflare's check for a challenge rule, and log it", async () => {
      const loaded = await load('<a>First Steps</a>');
      const { logger } = await import('@ta-x-lib');
      const infoSpy = vi.spyOn(logger, 'info').mockImplementation(() => {});
      sessionStorage.setItem(
        loaded.responsesKey,
        JSON.stringify([{ url: '/game/Area-86/achievements', challenge: true }])
      );

      const res = await fetch(page);

      expect([res.status, res.headers.get('cf-mitigated')]).toEqual([403, 'challenge']);
      expect(infoSpy).toHaveBeenCalledExactlyOnceWith('rewrite', `answered ${page} with Cloudflare's check`);
    });

    test("should leave the body of a response whose URL the rule doesn't name", async () => {
      const loaded = await load('<a>First Steps</a>');
      sessionStorage.setItem(loaded.responsesKey, JSON.stringify([twin]));

      const res = await fetch('https://www.trueachievements.com/game/Viva-Pinata/achievements');

      expect(await res.text()).toBe('<a>First Steps</a>');
    });

    test('should send the request as it is when only the responses have rules', async () => {
      const loaded = await load('<a>First Steps</a>');
      sessionStorage.setItem(loaded.responsesKey, JSON.stringify([twin]));

      await fetch(url, { method: 'POST', body });

      expect(await sent(loaded.fetchSpy).text()).toBe(body);
    });
  });

  test('should log and send the request unchanged when the rules are not valid JSON', async () => {
    const loaded = await load();
    const { logger } = await import('@ta-x-lib');
    const errorSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
    sessionStorage.setItem(loaded.requestsKey, '[not json');
    const options = { method: 'POST', body };

    await fetch(url, options);

    expect(loaded.fetchSpy).toHaveBeenCalledExactlyOnceWith(url, options);
    expect(errorSpy).toHaveBeenCalledOnce();
  });
});
