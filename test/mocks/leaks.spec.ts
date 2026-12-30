import { stubPageGlobal, useFakeTimers } from '@ta-x-test';

import { watchPage } from './leaks';

describe('test/mocks/leaks', () => {
  const listener = (): void => {};

  test('should name each listener left on the page, but not one taken off, aborted, or run once', () => {
    const left = watchPage();
    const stopped = new AbortController();

    document.addEventListener('ta-x-removed', listener);
    document.removeEventListener('ta-x-removed', listener);
    document.addEventListener('ta-x-aborted', listener, { signal: stopped.signal });
    document.addEventListener('ta-x-aborted', listener, { signal: stopped.signal, capture: true });
    stopped.abort();
    document.addEventListener('ta-x-once', listener, { once: true });
    document.addEventListener('ta-x-once', listener, { once: true, capture: true });
    document.dispatchEvent(new Event('ta-x-once'));
    expect(left()).toEqual([]);

    document.addEventListener('ta-x-left', listener, true);
    window.addEventListener('ta-x-left', listener);
    // Another listener: the one that captures stays
    document.removeEventListener('ta-x-left', listener);
    expect(left()).toEqual(['a ta-x-left listener on document', 'a ta-x-left listener on window']);

    document.removeEventListener('ta-x-left', listener, true);
    window.removeEventListener('ta-x-left', listener);
    expect(left()).toEqual([]);
  });

  test('should name a global added, replaced or deleted', () => {
    // Put back as the test ends
    stubPageGlobal('confirm', 'before');
    stubPageGlobal('prompt', 'before');
    stubPageGlobal('taXLeaksCheck', 'before');
    Reflect.deleteProperty(globalThis, 'taXLeaksCheck');
    const left = watchPage();

    Reflect.set(globalThis, 'confirm', 'after');
    Reflect.deleteProperty(globalThis, 'prompt');
    Reflect.set(globalThis, 'taXLeaksCheck', 'after');

    expect(left().sort()).toEqual([
      'the global confirm, replaced',
      'the global prompt, deleted',
      'the global taXLeaksCheck, added'
    ]);
  });

  // Vitest's getter for it stays the same
  test('should name a global of the page replaced by assigning to it', () => {
    const { XMLHttpRequest: original } = globalThis;
    const left = watchPage();

    globalThis.XMLHttpRequest = class extends original {};
    expect(left()).toEqual(['the global XMLHttpRequest, replaced']);

    globalThis.XMLHttpRequest = original;
    expect(left()).toEqual([]);
  });

  test("should name a storage's method a spy was left on, as restoring the spy does not take it off", () => {
    const setItem: unknown = Reflect.get(localStorage, 'setItem');
    onTestFinished(() => {
      Object.defineProperty(localStorage, 'setItem', { value: setItem, writable: true, configurable: true });
    });
    const left = watchPage();

    vi.spyOn(localStorage, 'setItem').mockRestore();

    expect(left()).toEqual(['localStorage.setItem, replaced']);
  });

  test('should name a cookie, without its value, and fake timers, but only for the test that left them', () => {
    const left = watchPage();
    useFakeTimers({ toFake: ['performance'] });
    document.cookie = 'TaXLeaksCheck=secret';
    onTestFinished(() => {
      document.cookie = 'TaXLeaksCheck=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    });

    expect(left()).toEqual(expect.arrayContaining(['the cookie TaXLeaksCheck', 'fake timers']));
    expect(watchPage()()).toEqual([]);
  });

  // In order: the last test checks what the guard took away after the one before
  describe('as a test ends', { shuffle: false }, () => {
    // After the guard's own check, which a clean-up in the test would come before
    afterAll(() => document.removeEventListener('ta-x-left', listener));

    // `test.fails` passes only because the guard fails the test once it has ended: nothing in it fails
    test.fails('should fail one that left a listener', () => {
      document.addEventListener('ta-x-left', listener);

      expect(listener).toBeTypeOf('function');
    });

    test.fails('should fail one that left a cookie and fake timers', () => {
      document.cookie = 'TaXLeaksCheck=left';
      // One timer, so the database's clean-up between them can still finish: the test would fail for that instead.
      // oxlint-disable-next-line vitest/no-restricted-vi-methods -- ours would put the timer back, leaving no leak
      vi.useFakeTimers({ toFake: ['performance'] });

      expect(document.cookie).toContain('TaXLeaksCheck');
    });

    test.fails('should fail one that left a spy on the storage', () => {
      vi.spyOn(localStorage, 'getItem').mockReturnValue('left');

      expect(localStorage.getItem('ta-x-left')).toBe('left');
    });

    test('should take that spy off, so the next test reads the storage itself', () => {
      expect(vi.isMockFunction(Reflect.get(localStorage, 'getItem'))).toBe(false);
      expect(localStorage.getItem('ta-x-left')).toBeNull();
    });

    test('should take the cookie and fake timers away, so the next test does not fail for them', () => {
      expect(document.cookie).not.toContain('TaXLeaksCheck');
      expect(vi.isFakeTimers()).toBe(false);
    });
  });
});
