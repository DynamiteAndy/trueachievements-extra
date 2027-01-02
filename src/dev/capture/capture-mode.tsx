// Dev builds only: capture mode (a tab preset with `capture: true`, tab-preset.ts: with `script: "off"` too, or with the
// script running, for a fixture a story shows). The page gets the capture panel and a console
// command, both of which save the page as a fixture (capture.ts):
//   document.dispatchEvent(new CustomEvent('ta-x-capture', { detail: JSON.stringify({ name, note, keep, … }) }))
// The detail is JSON, as an object from the page's console doesn't reach the script's world. What it did is logged
// and left on <html> (captureResultAttribute), for an agent driving the browser to read back. The response recorder
// (recorder.ts) is started and saved the same way:
//   document.dispatchEvent(new CustomEvent('ta-x-record', { detail: JSON.stringify({ match: '/ajaxfunctions' }) }))
//   document.dispatchEvent(new CustomEvent('ta-x-record', { detail: JSON.stringify({ save: 'name' }) }))
// For a request the site's own scripts send as the page loads, set `ta-x-record-on-load` in sessionStorage to the
// match and reload: the recorder starts with capture mode, before the site's scripts, once
import { counted, logger } from '@ta-x-lib';
import { render } from 'preact';

import {
  capturePage,
  checkFileName,
  downloadCapture,
  downloadText,
  forOursKey,
  leaveSelectorsForOurs,
  parseFields,
  readServerPage,
  scriptRunning,
  selectorsLeftForOurs,
  type CaptureOptions
} from './capture';
import { CapturePanel } from './CapturePanel';
import { readGamer } from './gamer';
import { startRecording, type Recording } from './recorder';

export const captureEvent = 'ta-x-capture';
export const recordEvent = 'ta-x-record';
export const captureResultAttribute = 'data-ta-x-capture';
export const recordOnLoadKey = 'ta-x-record-on-load';

const report = (result: string): string => {
  document.documentElement.setAttribute(captureResultAttribute, result);
  logger.warn('capture', result);
  return result;
};

let recording: Recording | undefined;

// Starts recording answers to requests whose address contains `match` (start), or stops and saves them as <save>.json
export const runRecord = async (options: () => { match?: string; save?: string }): Promise<string> => {
  document.documentElement.removeAttribute(captureResultAttribute);
  try {
    const { match, save } = options();
    if (save !== undefined) {
      if (!recording) {
        throw new Error('nothing is being recorded');
      }
      checkFileName(save);
      const stopped = recording;
      const file = await stopped.stop().finally(() => {
        recording = undefined;
      });
      const count = stopped.count() - stopped.lost();
      const lost = stopped.lost() ? `, ${stopped.lost()} left out: couldn't be read` : '';
      downloadText(`${save}.json`, file, 'application/json');
      return report(`saved ${save}.json (${counted(count, 'answer')}${lost}) to the downloads`);
    }
    void recording?.stop().catch(() => undefined);
    recording = startRecording(document, match ?? '');
    return report(`recording answers to ${match ? `addresses with "${match}"` : "every one of the site's requests"}`);
  } catch (error) {
    return report(`not recorded: ${error instanceof Error ? error.message : String(error)}`);
  }
};

// Captures and downloads the page (or, with `server`, that page as its server sends it), and says what happened. With
// the script running, it only reads the site selectors our components use, which the capture in a tab of the same
// page with the script off then keeps the rules for (capture.ts)
export const runCapture = async (options: () => CaptureOptions): Promise<string> => {
  // The last capture's result gone while this one runs (a server read waits on its fetch), so it isn't read as this
  // one's
  document.documentElement.removeAttribute(captureResultAttribute);
  let result: string;
  try {
    if (scriptRunning(document)) {
      const count = leaveSelectorsForOurs(document);
      return report(
        `read the site selectors our components use, ${count} with earlier reads of this page: show the next state ` +
          `and read again, or capture this page in a tab with the script off (ta-x-preset with script off and capture) within ` +
          `the hour`
      );
    }
    const chosen = options();
    const read = chosen.server ? await readServerPage(document, chosen.server) : undefined;
    const forOurs = selectorsLeftForOurs(document);
    const capture = capturePage(document, chosen, read, forOurs);
    downloadCapture(capture);
    // Used once: a later capture of the page, for a spec, has none of our components' CSS
    localStorage.removeItem(forOursKey);
    result =
      `saved ${capture.name}.html (${Math.round(capture.html.length / 1024)} KB) to the downloads` +
      (forOurs.length ? ', with the CSS our components use' : '');
  } catch (error) {
    result = `not captured: ${error instanceof Error ? error.message : String(error)}`;
  }
  return report(result);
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
  document.addEventListener(
    recordEvent,
    (event) => {
      void runRecord(() => JSON.parse(String((event as CustomEvent).detail)) as { match?: string; save?: string });
    },
    { signal }
  );
  // Taken off at once, so the next reload doesn't start another
  const onLoad = sessionStorage.getItem(recordOnLoadKey);
  if (onLoad !== null) {
    sessionStorage.removeItem(recordOnLoadKey);
    void runRecord(() => ({ match: onLoad }));
  }

  const host = document.createElement('div');
  host.className = 'ta-x-capture-host';
  const mount = (): void => {
    // The gamertag, kept for this tab's pages without the header (gamer.ts); a signed-in page without one is refused
    // at capture, not here
    try {
      readGamer(document);
    } catch {
      // Said when capturing
    }
    document.body.appendChild(host);
    render(
      <CapturePanel
        onCapture={(fields) => runCapture(() => parseFields(fields))}
        onRecord={(match) => runRecord(() => ({ match }))}
        onSaveRecording={(save) => runRecord(() => ({ save }))}
      />,
      host
    );
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount, { once: true, signal });
  } else {
    mount();
  }

  return () => {
    listening.abort();
    void recording?.stop().catch(() => undefined);
    recording = undefined;
    render(null, host);
    host.remove();
  };
};
