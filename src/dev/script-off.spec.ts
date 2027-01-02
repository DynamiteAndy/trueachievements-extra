import { logger } from '@ta-x-lib';

import { claimPage, runningAttribute, scriptOffMark } from '../claim-page';

import * as captureMode from './capture/capture-mode';
import { switchScriptOff } from './script-off';
import { tabPresetKey } from './tab-preset';

describe('script-off', () => {
  const setPreset = (preset: unknown): void => sessionStorage.setItem(tabPresetKey, JSON.stringify(preset));

  test('should switch the script off as the dev build loads it', async () => {
    setPreset({ script: 'off' });
    vi.resetModules();

    await import('./script-off');

    expect(document.documentElement.getAttribute(runningAttribute)).toBe(scriptOffMark);
  });

  test('should mark the page as taken, so the script stands down, while the preset says so', () => {
    setPreset({ script: 'off' });
    vi.spyOn(logger, 'warn').mockImplementation(() => {});

    switchScriptOff();

    expect(document.documentElement.getAttribute(runningAttribute)).toBe(scriptOffMark);
    expect(claimPage()).toBe(false);
  });

  test('should start capture mode as well when the preset says capture, and only then', () => {
    vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const started = vi.spyOn(captureMode, 'startCaptureMode').mockReturnValue(() => {});

    setPreset({ script: 'off' });
    switchScriptOff();
    expect(started).not.toHaveBeenCalled();

    setPreset({ script: 'off', capture: true });
    switchScriptOff();
    expect(started).toHaveBeenCalledOnce();
    expect(document.documentElement.getAttribute(runningAttribute)).toBe(scriptOffMark);
  });

  test("should keep another copy's claim, saying it can't switch that copy off, and start no capture mode", () => {
    // A release copy ordered above the dev script in Tampermonkey starts first
    document.documentElement.setAttribute(runningAttribute, 'trueachievements-extras.user.js');
    setPreset({ script: 'off', capture: true });
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const started = vi.spyOn(captureMode, 'startCaptureMode').mockReturnValue(() => {});

    switchScriptOff();

    expect(document.documentElement.getAttribute(runningAttribute)).toBe('trueachievements-extras.user.js');
    expect(started).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(
      'script-off',
      "trueachievements-extras.user.js started before the off switch, so it's still running: move the dev script above it in Tampermonkey"
    );
  });

  test('should start capture mode with the script still running when the preset only says capture', () => {
    setPreset({ capture: true });
    const started = vi.spyOn(captureMode, 'startCaptureMode').mockReturnValue(() => {});

    switchScriptOff();

    expect(started).toHaveBeenCalledOnce();
    expect(document.documentElement.hasAttribute(runningAttribute)).toBe(false);
    expect(claimPage()).toBe(true);
  });

  test('should leave the page alone without a preset', () => {
    switchScriptOff();

    expect(document.documentElement.hasAttribute(runningAttribute)).toBe(false);
    expect(claimPage()).toBe(true);
  });
});
