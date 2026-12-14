// Dev builds only (the dev entry runs this before the script; the release build never includes it).
//
// The off switch for one tab: with `ta-x-script-off` in the tab's sessionStorage, the page is marked as taken before
// any copy of the script starts (claim-page.ts), so none runs and nothing of ours is on the page or in its CSS, for
// capturing a fixture (the skill's live-site.md). It lasts through reloads until the key goes or the tab closes. Set
// to `capture`, it's capture mode: the page also gets the capture panel and console command (capture/capture-mode.tsx).
// Set to `capture-on`, the script isn't switched off, and capture mode runs alongside it, for a fixture a story shows
import { logger } from '@ta-x-lib';

import { runningAttribute, scriptOffMark } from '../claim-page';

import { startCaptureMode } from './capture/capture-mode';

export const scriptOffKey = 'ta-x-script-off';

export const captureModeValue = 'capture';

export const captureWithScriptValue = 'capture-on';

export const switchScriptOff = (): void => {
  const value = sessionStorage.getItem(scriptOffKey);
  if (value === null) {
    return;
  }
  if (value === captureWithScriptValue) {
    startCaptureMode();
    return;
  }
  // A copy ordered above the dev script in Tampermonkey has already started: its mark stays, so the page still names
  // what runs, and capture mode stays off, as the page has that copy's markup in it
  const running = document.documentElement.getAttribute(runningAttribute);
  if (running !== null && running !== scriptOffMark) {
    logger.warn(
      'script-off',
      `${running} started before the off switch, so it's still running: move the dev script above it in Tampermonkey`
    );
    return;
  }
  document.documentElement.setAttribute(runningAttribute, scriptOffMark);
  if (value === captureModeValue) {
    startCaptureMode();
  }
};

switchScriptOff();
