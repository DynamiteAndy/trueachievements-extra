import { Vista, interceptFetch, interceptXHR, type FetchContext } from '@rxliuli/vista';
import { logger } from '@ta-x-lib';

/**
 * What a request listener is given. `req` is the request as earlier listeners left it, so to layer a change on theirs,
 * build the replacement from `req` (`new Request(req.url, { method: req.method, headers: req.headers, body })`;
 * happy-dom ignores `body` in `new Request(req, { body })`). Call `modify()` to replace it; when several
 * listeners do, the last one's request is the one sent.
 */
export interface HttpRequestEvent {
  readonly req: Request;
  readonly modify: (fn: (req: Request) => Request | Promise<Request>) => Promise<void>;
}

/**
 * What a response listener is given. `res` is a Fetch-style Response for both `fetch()` and `XMLHttpRequest` traffic,
 * as earlier listeners left it; `modify()` replaces it, as for requests. A request that failed without an answer (a
 * dropped connection) comes as `Response.error()`, whose status is 0, and the page is given its error whatever
 * `modify()` does.
 */
export interface HttpResponseEvent {
  readonly req: Request;
  readonly res: Response;
  readonly modify: (fn: (res: Response) => Response | Promise<Response>) => Promise<void>;
}

// A listener returns false to say "not this one" (see `once`)
type Listener<Event> = (event: Event) => void | boolean | Promise<void | boolean>;

interface Matcher<Event> {
  once: boolean;
  callback: Listener<Event>;
  // A once listener's run still going (it's async, or waiting on a modify), which other traffic waits for
  running?: Promise<void>;
}

type Kind = 'request' | 'response';

/**
 * Intercepts `fetch()` and `XMLHttpRequest` traffic. Wraps `@rxliuli/vista` behind an `onRequest`/`onResponse`
 * registration API so call sites don't depend on Vista's middleware shape directly.
 *
 * It only intercepts while something listens: the first listener starts it and removing the last one stops it, which
 * gives the page its own `fetch` and `XMLHttpRequest` back.
 *
 * Vista patches `unsafeWindow`'s `fetch` and `XMLHttpRequest` where the manager provides one (dev builds grant it), so
 * there the script's own requests (`fetchOk`) don't pass through it; `applyRequestListeners` and
 * `applyResponseListeners` run the listeners over one of those. Release builds, without the grant, intercept the page's
 * requests too; whether the script's own pass through there is unchecked.
 *
 * Listeners run in registration order. A `once` listener runs once even with traffic in flight together: while one
 * run of it is still going (it's async, or waiting on a `modify()`), other traffic waits for that run before checking
 * whether it's still registered.
 */
class HttpInterceptServiceImpl {
  private vista: Vista<FetchContext> | null = null;
  // In registration order. Adding or removing one replaces the array, so traffic already going through the listeners
  // keeps the ones it started with: one added since doesn't run on it, and run skips one removed since
  private requestMatchers: Matcher<HttpRequestEvent>[] = [];
  private responseMatchers: Matcher<HttpResponseEvent>[] = [];

  /** Listens to requests before they're sent; `modify()` changes what's sent. Returns an unregister function. Pass
   * `once: true` to auto-unregister after this listener runs: the listener itself decides what matches, so return
   * `false` to say "not this one, keep listening", anything else counts as a match and unregisters. Without `once`,
   * call the returned function yourself once the listener's done its job. */
  onRequest(callback: Listener<HttpRequestEvent>, { once = false }: { once?: boolean } = {}): () => void {
    const matcher: Matcher<HttpRequestEvent> = { once, callback };
    this.requestMatchers = [...this.requestMatchers, matcher];
    this.start();

    return () => {
      this.remove('request', matcher);
    };
  }

  /** Listens to responses; `modify()` changes what the page is given. Returns an unregister function. Pass
   * `once: true` to auto-unregister after this listener runs, like `mutationObserver`'s `once`: there's no built-in
   * notion of "match" for arbitrary traffic, so the listener itself decides: return `false` to say "not this one, keep
   * listening", anything else counts as a match and unregisters. Without `once`, call the returned function yourself
   * once the listener's done its job, so it doesn't keep running against every response for the rest of the page's
   * life. */
  onResponse(callback: Listener<HttpResponseEvent>, { once = false }: { once?: boolean } = {}): () => void {
    const matcher: Matcher<HttpResponseEvent> = { once, callback };
    this.responseMatchers = [...this.responseMatchers, matcher];
    this.start();

    return () => {
      this.remove('response', matcher);
    };
  }

  /** Whether `fetch()` and `XMLHttpRequest` are being intercepted (while any listener is registered). */
  get intercepting(): boolean {
    return this.vista !== null;
  }

  /** Runs the request listeners over a request that doesn't pass through the page's `fetch` (the script's own), and
   * returns the request to send. */
  async applyRequestListeners(req: Request): Promise<Request> {
    let current = req;
    for (const matcher of this.requestMatchers) {
      await this.fire('request', matcher, (pending) => ({
        req: current,
        modify: (fn) => pending(async () => (current = await fn(current)))
      }));
    }

    return current;
  }

  /** Runs the response listeners over a response the page's `fetch` didn't fetch (the script's own), and returns the
   * response to use. */
  async applyResponseListeners(req: Request, res: Response): Promise<Response> {
    let current = res;
    for (const matcher of this.responseMatchers) {
      await this.fire('response', matcher, (pending) => ({
        req,
        res: current,
        modify: (fn) => pending(async () => (current = await fn(current)))
      }));
    }

    return current;
  }

  // Starts intercepting `fetch()` and `XMLHttpRequest` traffic, if it isn't already
  private start(): void {
    if (this.vista) {
      return;
    }

    this.vista = new Vista([interceptFetch, interceptXHR]).use(async (context, next) => {
      context.req = await this.applyRequestListeners(context.req);

      try {
        await next();
      } catch (error) {
        await this.applyResponseListeners(context.req, Response.error());
        throw error;
      }

      context.res = await this.applyResponseListeners(context.req, context.res);
    });

    this.vista.intercept();
  }

  private async fire<Event>(
    kind: Kind,
    matcher: Matcher<Event>,
    eventFor: (pending: (change: () => Promise<unknown>) => Promise<void>) => Event
  ): Promise<void> {
    if (!matcher.once) {
      return this.run(kind, matcher, eventFor);
    }

    // Nothing is awaited between the loop ending and running being set, so two waiters can't both start a run
    while (matcher.running) {
      await matcher.running;
    }
    const running = this.run(kind, matcher, eventFor);
    matcher.running = running;
    try {
      await running;
    } finally {
      if (matcher.running === running) {
        matcher.running = undefined;
      }
    }
  }

  private async run<Event>(
    kind: Kind,
    matcher: Matcher<Event>,
    eventFor: (pending: (change: () => Promise<unknown>) => Promise<void>) => Event
  ): Promise<void> {
    // The loop goes over the listeners it started with: one unregistered since (an earlier listener's doing, or a once
    // listener that matched) doesn't run
    if (!this.matchers(kind).includes(matcher)) {
      return;
    }

    // Changes the listener asked for, waited for before the next listener sees the request or response (even if the
    // listener didn't await its modify)
    const changes: Promise<unknown>[] = [];
    const pending = (change: () => Promise<unknown>): Promise<void> => {
      const done = change();
      changes.push(done);
      const result = done.then(() => undefined);
      // A listener that didn't await its modify drops this promise; the failure is logged below instead
      result.catch(() => undefined);
      return result;
    };

    // A once listener that throws counts as done, so it's removed rather than left listening (and the interception
    // left on)
    let matched = true;
    let threw = false;
    try {
      const result = matcher.callback(eventFor(pending));
      matched = (result instanceof Promise ? await result : result) !== false;
    } catch (error) {
      threw = true;
      logger.error('httpIntercept', `${kind} listener threw`, error);
    }

    // Even when the listener threw, so a change it asked for can't land after the next listener starts
    if (changes.length > 0) {
      const failed = (await Promise.allSettled(changes)).find((r) => r.status === 'rejected');
      // A listener that awaited a failed modify threw the same error, already logged
      if (failed && !threw) {
        logger.error('httpIntercept', `${kind} listener threw`, failed.reason);
      }
    }

    if (matcher.once && matched) {
      this.remove(kind, matcher);
    }
  }

  private matchers(kind: Kind): Matcher<never>[] {
    return kind === 'request' ? this.requestMatchers : this.responseMatchers;
  }

  // Gives the page its own `fetch()` and `XMLHttpRequest` back once nothing listens. A request already on its way still
  // finishes
  private remove(kind: Kind, matcher: Matcher<never>): void {
    if (kind === 'request') {
      this.requestMatchers = this.requestMatchers.filter((m) => m !== matcher);
    } else {
      this.responseMatchers = this.responseMatchers.filter((m) => m !== matcher);
    }

    if (this.requestMatchers.length === 0 && this.responseMatchers.length === 0) {
      this.vista?.destroy();
      this.vista = null;
    }
  }

  /** Stops intercepting and clears listeners. Mainly useful for tests. */
  stop(): void {
    this.vista?.destroy();
    this.vista = null;
    this.requestMatchers = [];
    this.responseMatchers = [];
  }
}

export const httpIntercept = new HttpInterceptServiceImpl();
