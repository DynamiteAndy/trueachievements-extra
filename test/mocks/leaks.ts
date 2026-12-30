// The guard on the page spec files share (isolate: false): a test that leaves something there which the resets before
// each test (page.ts, settings.ts, setup.ts) don't undo fails, naming it, rather than a later test failing for it in
// some orders only. It watches the listeners on the page itself, the page's globals, its storages' methods, cookies and
// fake timers.

interface PageListener {
  on: string;
  type: string;
  listener: unknown;
  capture: boolean;
}

// The page outlives each spec file's fresh modules, so what's listening is kept on it
const listenersKey = Symbol.for('ta-x-page-listeners');
const kept = globalThis as unknown as { [listenersKey]?: Set<PageListener> };

const captures = (options: unknown): boolean =>
  typeof options === 'object' && options !== null ? Boolean((options as { capture?: boolean }).capture) : !!options;

// Keeps note of what's added to and removed from an event target of the page. happy-dom takes off a listener whose signal
// aborts, or whose one run is over, without saying whether it captured, so those are noted here
const followListeners = (listening: Set<PageListener>, on: string, target: EventTarget): void => {
  const add = target.addEventListener.bind(target);
  const remove = target.removeEventListener.bind(target);
  const find = (type: string, listener: unknown, options: unknown): PageListener | undefined =>
    [...listening].find(
      (each) => each.on === on && each.type === type && each.listener === listener && each.capture === captures(options)
    );

  target.addEventListener = (type: string, listener: EventListener | null, options?: AddEventListenerOptions) => {
    const signal = options?.signal;
    if (listener && !signal?.aborted && !find(type, listener, options)) {
      const added = { on, type, listener, capture: captures(options) };
      listening.add(added);
      const gone = () => listening.delete(added);
      signal?.addEventListener('abort', gone, { once: true });
      if (options?.once) {
        // Ahead of the listener itself, which may stop the event there
        add(type, gone, { capture: added.capture, once: true });
      }
    }
    add(type, listener, options);
  };
  target.removeEventListener = (type: string, listener: EventListener | null, options?: EventListenerOptions) => {
    const removed = find(type, listener, options);
    if (removed) {
      listening.delete(removed);
    }
    remove(type, listener, options);
  };
};

const pageListeners = (): Set<PageListener> => {
  if (!kept[listenersKey]) {
    const listening = new Set<PageListener>();
    followListeners(listening, 'document', document);
    followListeners(listening, 'window', window);
    kept[listenersKey] = listening;
  }

  return kept[listenersKey];
};

const cookies = (): string[] => document.cookie.split('; ').filter(Boolean);

// What each global holds. Vitest gives the page's through getters that stay the same when one is assigned to, so a
// function or class is noted by what its getter returns; other values, such as the scroll position, change by themselves
const globals = (): Map<string, unknown> =>
  new Map(
    Object.getOwnPropertyNames(globalThis).map((name) => {
      const value: unknown = Reflect.get(globalThis, name);
      const steady = typeof value === 'function' || !Object.getOwnPropertyDescriptor(globalThis, name)?.get;
      return [name, steady ? value : undefined];
    })
  );

interface StorageMethod {
  name: string;
  storage: Storage;
  method: 'getItem' | 'setItem' | 'removeItem' | 'clear' | 'key';
  value: unknown;
}

// What each method of the page's storages is. A spy on one stays, as neither restoreMocks nor mockRestore can take it off
// happy-dom's storage, which refuses to have its methods deleted
const storageMethods = (): StorageMethod[] =>
  Object.entries({ localStorage, sessionStorage }).flatMap(([on, storage]) =>
    (['getItem', 'setItem', 'removeItem', 'clear', 'key'] as const).map((method) => ({
      name: `${on}.${method}`,
      storage,
      method,
      value: Reflect.get(storage, method)
    }))
  );

const replacedSince = (before: StorageMethod[]): StorageMethod[] => {
  const now = new Map(storageMethods().map(({ name, value }) => [name, value]));
  return before.filter(({ name, value }) => now.get(name) !== value);
};

const putBack = (methods: StorageMethod[]): void =>
  methods.forEach(({ storage, method, value }) => {
    Object.defineProperty(storage, method, { value, writable: true, configurable: true });
  });

// axe-core's own (test/support/axe.ts), which it adds as it loads and never takes away. Nothing of ours reads them
const axeLeaves = new Set([
  'the global axe, added',
  'the global __core-js_shared__, added',
  'a message listener on window'
]);

// Notes how the page is now. Call what it returns for what has been left on it since, in words
export const watchPage = (): (() => string[]) => {
  const listening = pageListeners();
  const listeners = new Set(listening);
  const before = globals();
  const storageBefore = storageMethods();
  const cookiesBefore = cookies();
  const fakeTimersBefore = vi.isFakeTimers();

  return () => {
    const now = globals();
    const changed = [...new Set([...before.keys(), ...now.keys()])].flatMap((name) => {
      if (!now.has(name)) {
        return [`the global ${name}, deleted`];
      }
      if (!before.has(name)) {
        return [`the global ${name}, added`];
      }
      return Object.is(before.get(name), now.get(name)) ? [] : [`the global ${name}, replaced`];
    });

    return [
      ...[...listening].filter((each) => !listeners.has(each)).map(({ on, type }) => `a ${type} listener on ${on}`),
      ...changed,
      ...replacedSince(storageBefore).map(({ name }) => `${name}, replaced`),
      ...cookies()
        .filter((cookie) => !cookiesBefore.includes(cookie))
        .map((cookie) => `the cookie ${cookie.split('=')[0]}`),
      ...(vi.isFakeTimers() && !fakeTimersBefore ? ['fake timers'] : [])
    ].filter((leak) => !axeLeaves.has(leak));
  };
};

// Registered before any other hook, so its end-of-test check runs last, after the test's own clean-up
beforeEach(() => {
  const left = watchPage();
  const storageBefore = storageMethods();

  onTestFinished(async () => {
    // Spies, which restoreMocks takes off before the next test, aren't left behind
    vi.restoreAllMocks();
    if (left().length > 0 && !vi.isFakeTimers()) {
      // An unmounted component's effects are cleaned up after the next frame
      await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    }

    const leaks = left();
    if (leaks.length > 0) {
      // Taken away, so that only this test fails for them
      vi.useRealTimers();
      putBack(replacedSince(storageBefore));
      cookies().forEach((cookie) => {
        document.cookie = `${cookie.split('=')[0]}=; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
      });

      throw new Error(
        `This test left ${leaks.join(', ')} on the page later spec files share: undo it with onTestFinished` +
          ' (stubPageGlobal puts a global back, useFakeTimers the real timers; a spy on localStorage or sessionStorage' +
          " can't be taken off, so stub the storage itself with stubPageGlobal)"
      );
    }
  });
});
