// Dev builds only (the dev entry runs this before the script; the release build never includes it).
//
// The off switch and capture mode for one tab, by its preset (tab-preset.ts). With `script: "off"` the page is marked
// as taken before any copy of the script starts (claim-page.ts), so none runs and nothing of ours is on the page or in
// its CSS, for capturing a fixture (the skill's capture.md). With `capture: true` the page also gets the capture panel
// and console command (capture/capture-mode.tsx), beside the running script if it isn't off, for a fixture a story shows
import { logger } from '@ta-x-lib';

import { runningAttribute, scriptOffMark } from '../claim-page';

import { startCaptureMode } from './capture/capture-mode';
import { readTabPreset } from './tab-preset';

export const switchScriptOff = (): void => {
  const preset = readTabPreset();
  if (preset?.scriptOff) {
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
  }
  if (preset?.capture) {
    startCaptureMode();
  }
};

switchScriptOff();
