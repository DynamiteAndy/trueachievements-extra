import { logger } from '@ta-x-lib';

// Sets off the site's own handlers (a click, a change) and tells whether they ran without an error. One that throws,
// such as a call to a function the site no longer has, doesn't throw to us: the browser reports it on the window
// before the event returns. It's logged as an error of ours, in place of the browser's report of an uncaught one
export const siteHandled = (setOff: () => void): boolean => {
  let handled = true;
  const onError = (event: ErrorEvent): void => {
    handled = false;
    event.preventDefault();
    logger.error('site-handlers', "the site's own handler failed", event.error ?? event.message);
  };

  window.addEventListener('error', onError);
  try {
    setOff();
  } finally {
    window.removeEventListener('error', onError);
  }

  return handled;
};
