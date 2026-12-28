import { logger } from '@ta-x-lib';
import { stubPageFetch, stubPageGlobal } from '@ta-x-test';

import { httpIntercept } from './http-intercept';

describe('HttpInterceptService', () => {
  // By default the page's fetch answers every request with 200 "ok"
  let siteFetch: ReturnType<typeof stubPageFetch<() => Promise<Response>>>;
  beforeEach(() => {
    siteFetch = stubPageFetch(async () => new Response('ok'));
  });

  test('delivers response events, with their request, to listeners', async () => {
    const seen: [string, number][] = [];

    httpIntercept.onResponse((event) => {
      seen.push([event.req.url, event.res.status]);
    });

    const res = await fetch('https://example.com/api');

    expect(seen).toEqual([['https://example.com/api', 200]]);
    expect(res.status).toBe(200);
  });

  test('should tell listeners about a request that failed, and still give the page its error', async () => {
    const dropped = new TypeError('Failed to fetch');
    siteFetch.mockRejectedValue(dropped);
    const seen: [string, string, number][] = [];
    httpIntercept.onResponse(({ req, res }) => {
      seen.push([req.url, res.type, res.status]);
    });

    await expect(fetch('https://example.com/api')).rejects.toBe(dropped);

    expect(seen).toEqual([['https://example.com/api', 'error', 0]]);
  });

  test('should only intercept while something listens, leaving the page its own fetch otherwise', async () => {
    expect(httpIntercept.intercepting).toBe(false);
    expect(globalThis.fetch).toBe(siteFetch);

    const stopFirst = httpIntercept.onResponse(() => {});
    const stopSecond = httpIntercept.onResponse(() => {});
    const patchedFetch = globalThis.fetch;

    expect(httpIntercept.intercepting).toBe(true);
    expect(patchedFetch).not.toBe(siteFetch);

    // A second listener doesn't patch again, and removing one of two keeps intercepting
    stopFirst();
    expect(globalThis.fetch).toBe(patchedFetch);

    stopSecond();
    expect(httpIntercept.intercepting).toBe(false);
    expect(globalThis.fetch).toBe(siteFetch);
  });

  test('should give the page its own fetch back once a one-off listener has matched', async () => {
    const seen: string[] = [];

    // Like the sticky header waiting for the gamer header
    httpIntercept.onResponse(
      ({ req }) => {
        if (!req.url.endsWith('/gamerheader')) {
          return false;
        }
        seen.push(req.url);
      },
      { once: true }
    );

    await fetch('https://example.com/other');
    expect(httpIntercept.intercepting).toBe(true);

    await fetch('https://example.com/gamerheader');

    expect(seen).toEqual(['https://example.com/gamerheader']);
    expect(httpIntercept.intercepting).toBe(false);
    expect(globalThis.fetch).toBe(siteFetch);
  });

  test('should run a one-off listener once for two matching requests in flight together', async () => {
    const seen: string[] = [];
    httpIntercept.onResponse(
      ({ req }) => {
        seen.push(req.url);
      },
      { once: true }
    );

    await Promise.all([fetch('https://example.com/first'), fetch('https://example.com/second')]);

    expect(seen).toHaveLength(1);
    expect(httpIntercept.intercepting).toBe(false);
  });

  // Async, and calling modify, both keep a run going past the point where the other request checks the listener
  test.each([
    {
      kind: 'an async response',
      listen: (seen: string[]) =>
        httpIntercept.onResponse(
          async ({ req }) => {
            await Promise.resolve();
            seen.push(req.url);
          },
          { once: true }
        )
    },
    {
      kind: 'a modifying response',
      listen: (seen: string[]) =>
        httpIntercept.onResponse(
          ({ req, modify }) => {
            seen.push(req.url);
            void modify(async (res) => res);
          },
          { once: true }
        )
    },
    {
      kind: 'an async request',
      listen: (seen: string[]) =>
        httpIntercept.onRequest(
          async ({ req }) => {
            await Promise.resolve();
            seen.push(req.url);
          },
          { once: true }
        )
    },
    {
      kind: 'a modifying request',
      listen: (seen: string[]) =>
        httpIntercept.onRequest(
          ({ req, modify }) => {
            seen.push(req.url);
            void modify(async (r) => r);
          },
          { once: true }
        )
    }
  ])('should run $kind one-off listener once for two requests in flight together', async ({ listen }) => {
    const seen: string[] = [];
    listen(seen);

    await Promise.all([fetch('https://example.com/first'), fetch('https://example.com/second')]);

    expect(seen).toHaveLength(1);
    expect(httpIntercept.intercepting).toBe(false);
  });

  test('should still run a one-off listener for the next request when its first run says not this one', async () => {
    const seen: string[] = [];
    httpIntercept.onResponse(
      async ({ req }) => {
        await Promise.resolve();
        seen.push(req.url);
        return req.url.endsWith('/second') || false;
      },
      { once: true }
    );

    await Promise.all(['first', 'second', 'third'].map((page) => fetch(`https://example.com/${page}`)));

    // Nor for the third, which waited too, as the second was the one
    expect(seen).toEqual(['https://example.com/first', 'https://example.com/second']);
    expect(httpIntercept.intercepting).toBe(false);
  });

  test('unregistering one listener leaves other listeners registered', async () => {
    const calls: string[] = [];
    const unregisterFirst = httpIntercept.onResponse(() => {
      calls.push('first');
    });
    httpIntercept.onResponse(() => {
      calls.push('second');
    });

    unregisterFirst();
    await fetch('https://example.com/api');

    expect(calls).toEqual(['second']);
  });

  test("doesn't run a listener an earlier one unregistered during the same response", async () => {
    const calls: string[] = [];
    let unregisterSecond = (): void => undefined;
    httpIntercept.onResponse(() => {
      calls.push('first');
      unregisterSecond();
    });
    unregisterSecond = httpIntercept.onResponse(
      () => {
        calls.push('second');
      },
      { once: true }
    );

    await fetch('https://example.com/api');

    expect(calls).toEqual(['first']);
  });

  test('once: true removes a listener that throws, giving the page its fetch back', async () => {
    const logged = vi.spyOn(logger, 'error').mockImplementation(() => {});
    let calls = 0;

    httpIntercept.onResponse(
      () => {
        calls++;
        throw new Error('broken');
      },
      { once: true }
    );

    await fetch('https://example.com/first');
    await fetch('https://example.com/second');

    expect(calls).toBe(1);
    expect(logged).toHaveBeenCalledOnce();
    expect(globalThis.fetch).toBe(siteFetch);
  });

  test('the unregister function returned alongside once: true is still safe to call after it already auto-unregistered', async () => {
    const calls: string[] = [];
    const unregister = httpIntercept.onResponse(
      () => {
        calls.push('called');
      },
      { once: true }
    );

    await fetch('https://example.com/first');
    expect(() => unregister()).not.toThrow();

    await fetch('https://example.com/second');
    expect(calls).toEqual(['called']);
  });

  test('stop clears listeners so they no longer fire', async () => {
    const calls: string[] = [];
    httpIntercept.onResponse(() => {
      calls.push('called');
    });
    httpIntercept.stop();

    expect(httpIntercept.intercepting).toBe(false);
    await fetch('https://example.com/api');

    expect(calls).toEqual([]);
  });

  describe('modify', () => {
    // A copy of the request with another body. Built from its parts: happy-dom ignores `body` in `new Request(req, {
    // body })`
    const withBody = (req: Request, body: string): Request =>
      new Request(req.url, { method: req.method, headers: req.headers, body });

    // The body the page's fetch was sent, however Vista passed the request on
    const sentBody = async (): Promise<string> => {
      const [input, init] = siteFetch.mock.calls[0] as unknown as [RequestInfo, RequestInit | undefined];
      return new Request(input, init).text();
    };

    test('should send the request a request listener changed, building on what earlier listeners changed', async () => {
      httpIntercept.onRequest(async ({ req, modify }) => {
        const body = await req.clone().text();
        await modify(() => withBody(req, `${body}-first`));
      });
      httpIntercept.onRequest(async ({ req, modify }) => {
        const body = await req.clone().text();
        await modify(() => withBody(req, `${body}-second`));
      });

      await fetch('https://example.com/api', { method: 'POST', body: 'sent' });

      expect(await sentBody()).toBe('sent-first-second');
    });

    test("should wait for a change the listener didn't await before the next listener sees the request", async () => {
      const seen: string[] = [];
      // A change that takes a timer tick, longer than the microtasks between listeners
      httpIntercept.onRequest(({ req, modify }) => {
        void modify(async () => {
          await new Promise((resolve) => setTimeout(resolve, 0));
          return withBody(req, 'changed');
        });
      });
      httpIntercept.onRequest(async ({ req }) => {
        seen.push(await req.clone().text());
      });

      await fetch('https://example.com/api', { method: 'POST', body: 'sent' });

      expect(seen).toEqual(['changed']);
      expect(await sentBody()).toBe('changed');
    });

    test('should give the page the response a response listener changed', async () => {
      httpIntercept.onResponse(({ modify }) => {
        void modify(() => new Response('changed', { status: 202 }));
      });

      const res = await fetch('https://example.com/api');

      expect(res.status).toBe(202);
      expect(await res.text()).toBe('changed');
    });

    test('should give the page the response the last response listener changed, building on earlier ones', async () => {
      httpIntercept.onResponse(async ({ res, modify }) => {
        const body = await res.clone().text();
        await modify(() => new Response(`${body}-first`, { status: 202 }));
      });
      httpIntercept.onResponse(async ({ res, modify }) => {
        const body = await res.clone().text();
        await modify(() => new Response(`${body}-second`, { status: res.status + 1 }));
      });

      const res = await fetch('https://example.com/api');

      expect(res.status).toBe(203);
      expect(await res.text()).toBe('ok-first-second');
    });

    test('should only intercept while a request listener listens, and remove a once one that matched', async () => {
      httpIntercept.onRequest(({ req }) => req.url.endsWith('/wanted') || false, { once: true });
      expect(httpIntercept.intercepting).toBe(true);

      await fetch('https://example.com/other');
      expect(httpIntercept.intercepting).toBe(true);

      await fetch('https://example.com/wanted');
      expect(httpIntercept.intercepting).toBe(false);
      expect(globalThis.fetch).toBe(siteFetch);
    });

    test("should run the request listeners over a request that doesn't go through the page's fetch", async () => {
      httpIntercept.onRequest(({ req, modify }) => {
        void modify(() => withBody(req, 'changed'));
      });

      const req = await httpIntercept.applyRequestListeners(
        new Request('https://example.com/api', { method: 'POST', body: 'sent' })
      );

      expect(await req.text()).toBe('changed');
      expect(siteFetch).not.toHaveBeenCalled();
    });

    test("should run the response listeners over a response that didn't come through the page's fetch", async () => {
      httpIntercept.onResponse(({ req, modify }) => {
        void modify(() => new Response(`changed for ${new URL(req.url).pathname}`));
      });

      const res = await httpIntercept.applyResponseListeners(
        new Request('https://example.com/api'),
        new Response('received')
      );

      expect(await res.text()).toBe('changed for /api');
      expect(siteFetch).not.toHaveBeenCalled();
    });

    test('should send the request unchanged when a request listener throws', async () => {
      const logged = vi.spyOn(logger, 'error').mockImplementation(() => {});
      httpIntercept.onRequest(() => {
        throw new Error('request listener broke');
      });

      await fetch('https://example.com/api', { method: 'POST', body: 'sent' });

      expect(await sentBody()).toBe('sent');
      expect(logged).toHaveBeenCalledExactlyOnceWith('httpIntercept', 'request listener threw', expect.any(Error));
    });

    // Vitest fails the run on an unhandled rejection, so this also checks the dropped modify promise is handled
    test("should send the request unchanged and log once when a change the listener didn't await throws", async () => {
      const logged = vi.spyOn(logger, 'error').mockImplementation(() => {});
      httpIntercept.onRequest(({ modify }) => {
        void modify(() => {
          throw new Error('change broke');
        });
      });

      await fetch('https://example.com/api', { method: 'POST', body: 'sent' });

      expect(await sentBody()).toBe('sent');
      expect(logged).toHaveBeenCalledExactlyOnceWith('httpIntercept', 'request listener threw', expect.any(Error));
    });

    test('should log once when a listener awaits a change that throws', async () => {
      const logged = vi.spyOn(logger, 'error').mockImplementation(() => {});
      httpIntercept.onRequest(async ({ modify }) => {
        await modify(() => {
          throw new Error('change broke');
        });
      });

      await fetch('https://example.com/api', { method: 'POST', body: 'sent' });

      expect(await sentBody()).toBe('sent');
      expect(logged).toHaveBeenCalledExactlyOnceWith('httpIntercept', 'request listener threw', expect.any(Error));
    });

    test('should wait for a change asked for before the listener threw, before the next listener sees the request', async () => {
      vi.spyOn(logger, 'error').mockImplementation(() => {});
      const seen: string[] = [];
      httpIntercept.onRequest(({ req, modify }) => {
        void modify(async () => {
          await new Promise((resolve) => setTimeout(resolve, 0));
          return withBody(req, 'changed');
        });
        throw new Error('request listener broke');
      });
      httpIntercept.onRequest(async ({ req }) => {
        seen.push(await req.clone().text());
      });

      await fetch('https://example.com/api', { method: 'POST', body: 'sent' });

      expect(seen).toEqual(['changed']);
      expect(await sentBody()).toBe('changed');
    });
  });

  test("doesn't run a listener added while a request or response is already going through the listeners", async () => {
    const lateRan: string[] = [];
    httpIntercept.onRequest(
      () => {
        httpIntercept.onRequest(() => {
          lateRan.push('request');
        });
      },
      { once: true }
    );
    httpIntercept.onResponse(
      () => {
        httpIntercept.onResponse(() => {
          lateRan.push('response');
        });
      },
      { once: true }
    );

    await fetch('https://example.com/api');
    expect(lateRan).toEqual([]);

    await fetch('https://example.com/api');
    expect(lateRan).toEqual(['request', 'response']);
  });

  describe('a listener that throws', () => {
    beforeEach(() => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    test("doesn't stop the response, or the response listeners after it", async () => {
      const after: number[] = [];
      httpIntercept.onResponse(() => {
        throw new Error('response listener broke');
      });
      httpIntercept.onResponse((event) => {
        after.push(event.res.status);
      });

      const res = await fetch('https://example.com/api');

      expect(await res.text()).toBe('ok');
      expect(after).toEqual([200]);
    });
  });

  describe('XMLHttpRequest traffic', () => {
    // A stand-in for the browser's XMLHttpRequest (happy-dom's would go to the network): it answers every request with
    // 201 "xhr ok" (not 200, which a Response gives by default). The interceptor wraps whichever XMLHttpRequest is the
    // page's when it starts
    class FakeXHR extends EventTarget {
      static readonly DONE = 4;
      static readonly LOADING = 3;
      responseType: XMLHttpRequestResponseType = '';
      // Its response, read through getters: the interceptor reads them as `super.status` and so on, which an own
      // field wouldn't answer
      private answer = { readyState: 0, status: 0, statusText: '', body: '' };

      get readyState(): number {
        return this.answer.readyState;
      }

      get status(): number {
        return this.answer.status;
      }

      get statusText(): string {
        return this.answer.statusText;
      }

      get response(): string {
        return this.answer.body;
      }

      get responseText(): string {
        return this.answer.body;
      }

      open(): void {}

      setRequestHeader(): void {}

      getAllResponseHeaders(): string {
        return 'content-type: text/plain\r\n';
      }

      send(): void {
        queueMicrotask(() => {
          this.answer = { readyState: 4, status: 201, statusText: 'Created', body: 'xhr ok' };
          ['readystatechange', 'load', 'loadend'].forEach((type) => this.dispatchEvent(new Event(type)));
        });
      }
    }

    // Sends a GET through the page's XMLHttpRequest, resolving with it once loaded
    const get = (url: string): Promise<XMLHttpRequest> =>
      new Promise((resolve) => {
        const xhr = new XMLHttpRequest();
        xhr.addEventListener('load', () => resolve(xhr));
        xhr.open('GET', url);
        xhr.send();
      });

    beforeEach(() => {
      stubPageGlobal('XMLHttpRequest', FakeXHR);
    });

    test('delivers response events, with their request, to listeners, and the response to the page', async () => {
      const responses: [string, number][] = [];
      const bodies: Promise<string>[] = [];
      httpIntercept.onResponse((event) => {
        responses.push([event.req.url, event.res.status]);
        bodies.push(event.res.clone().text());
      });

      const xhr = await get('https://example.com/xhr');

      expect(responses).toEqual([['https://example.com/xhr', 201]]);
      expect(await Promise.all(bodies)).toEqual(['xhr ok']);
      expect(xhr.status).toBe(201);
      expect(xhr.responseText).toBe('xhr ok');
    });

    test('should give the page the response a response listener changed', async () => {
      httpIntercept.onResponse(({ modify }) => {
        void modify(() => new Response('changed', { status: 202 }));
      });

      const xhr = await get('https://example.com/xhr');

      expect(xhr.status).toBe(202);
      expect(xhr.responseText).toBe('changed');
    });

    test('gives the page its own XMLHttpRequest back once nothing listens', async () => {
      const unregister = httpIntercept.onResponse(() => undefined);
      expect(XMLHttpRequest).not.toBe(FakeXHR);

      unregister();

      expect(XMLHttpRequest).toBe(FakeXHR);
    });
  });
});
