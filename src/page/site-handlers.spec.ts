import { logger } from '@ta-x-lib';

import type { MockInstance } from 'vitest';

import { siteHandled } from './site-handlers';

describe('page/site-handlers', () => {
  const failure = new ReferenceError('Postback is not defined');
  // As the browser does for a handler that throws. False once a listener has cancelled its report of it as uncaught
  const reportError = (error: Error | null = failure): boolean =>
    window.dispatchEvent(new ErrorEvent('error', { error, message: failure.message, cancelable: true }));
  let logged: MockInstance<typeof logger.error>;

  beforeEach(() => {
    logged = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
  });

  test('should say the site handled an event none of its handlers threw on', () => {
    const setOff = vi.fn<() => void>();

    expect(siteHandled(setOff)).toBe(true);
    expect(setOff).toHaveBeenCalledOnce();
  });

  test("should say it didn't when a handler's error is reported", () => {
    expect(siteHandled(() => reportError())).toBe(false);
  });

  test.each([
    { name: 'the error', error: failure, says: failure },
    { name: 'its message, when the browser gives no error', error: null, says: failure.message }
  ])('should log $name as an error of ours, not an uncaught one', ({ error, says }) => {
    let uncaught = true;

    siteHandled(() => {
      uncaught = reportError(error);
    });

    expect(uncaught).toBe(false);
    expect(logged).toHaveBeenCalledExactlyOnceWith('site-handlers', "the site's own handler failed", says);
  });

  test('should take no notice of errors before or after', () => {
    expect(reportError()).toBe(true);
    const handled = siteHandled(() => undefined);
    expect(reportError()).toBe(true);

    expect(logged).not.toHaveBeenCalled();
    expect(handled).toBe(true);
    expect(siteHandled(() => undefined)).toBe(true);
  });
});
