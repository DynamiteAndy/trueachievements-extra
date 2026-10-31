// Dev builds only: capture mode (script-off.ts, with `ta-x-script-off` set to `capture`). The script stays off, and the
// page gets the capture panel and a console command, both of which save the page as a fixture (capture.ts):
//   document.dispatchEvent(new CustomEvent('ta-x-capture', { detail: JSON.stringify({ name, note, keep, … }) }))
// The detail is JSON, as an object from the page's console doesn't reach the script's world. What it did is logged
// and left on <html> (captureResultAttribute), for an agent driving the browser to read back.
import { logger } from '@ta-x-lib';
import { render } from 'preact';

import { capturePage, downloadCapture, parseFields, readServerPage, type CaptureOptions } from './capture';
import { CapturePanel } from './CapturePanel';

export const captureEvent = 'ta-x-capture';
export const captureResultAttribute = 'data-ta-x-capture';

// Captures and downloads the page (or, with `server`, that page as its server sends it), and says what happened
export const runCapture = async (options: () => CaptureOptions): Promise<string> => {
  // The last capture's result gone while this one runs (a server read waits on its fetch), so it isn't read as this
  // one's
  document.documentElement.removeAttribute(captureResultAttribute);
  let result: string;
  try {
    const chosen = options();
    const read = chosen.server ? await readServerPage(document, chosen.server) : undefined;
    const capture = capturePage(document, chosen, read);
    downloadCapture(capture);
    result = `saved ${capture.name}.html (${Math.round(capture.html.length / 1024)} KB) to the downloads`;
  } catch (error) {
    result = `not captured: ${error instanceof Error ? error.message : String(error)}`;
  }
  document.documentElement.setAttribute(captureResultAttribute, result);
  logger.warn('capture', result);
  return result;
};

// Returns its stop (the dev build never stops it; a spec does): the listeners off, and the panel gone
export const startCaptureMode = (): (() => void) => {
  const listening = new AbortController();
  const { signal } = listening;
  document.addEventListener(
    captureEvent,
    (event) => {
      void runCapture(() => JSON.parse(String((event as CustomEvent).detail)) as CaptureOptions);
    },
    { signal }
  );

  const host = document.createElement('div');
  host.className = 'ta-x-capture-host';
  const mount = (): void => {
    document.body.appendChild(host);
    render(<CapturePanel onCapture={(fields) => runCapture(() => parseFields(fields))} />, host);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true, signal });
  } else {
    mount();
  }

  return () => {
    listening.abort();
    render(null, host);
    host.remove();
  };
};
