import { logger } from '@ta-x-lib';

import { claimPage, runningAttribute, scriptOffMark } from '../claim-page';

import * as captureMode from './capture/capture-mode';
import { captureModeValue, captureWithScriptValue, scriptOffKey, switchScriptOff } from './script-off';

describe('script-off', () => {
  // Each test is a new page load, with no copy running yet
  beforeEach(() => {
    document.documentElement.removeAttribute(runningAttribute);
  });

  test('should mark the page as taken, so the script stands down, while the tab has the key', () => {
    sessionStorage.setItem(scriptOffKey, '');
    onTestFinished(() => sessionStorage.removeItem(scriptOffKey));
    vi.spyOn(logger, 'warn').mockImplementation(() => {});

    switchScriptOff();

    expect(document.documentElement.getAttribute(runningAttribute)).toBe(scriptOffMark);
    expect(claimPage()).toBe(false);
  });

  test('should start capture mode as well when the key says capture, and only then', () => {
    vi.spyOn(logger, 'warn').mockImplementation(() => {});
    const started = vi.spyOn(captureMode, 'startCaptureMode').mockReturnValue(() => {});
    onTestFinished(() => sessionStorage.removeItem(scriptOffKey));

    sessionStorage.setItem(scriptOffKey, '');
    switchScriptOff();
    expect(started).not.toHaveBeenCalled();

    sessionStorage.setItem(scriptOffKey, captureModeValue);
    switchScriptOff();
    expect(started).toHaveBeenCalledOnce();
    expect(document.documentElement.getAttribute(runningAttribute)).toBe(scriptOffMark);
  });

  test("should keep another copy's claim, saying it can't switch that copy off, and start no capture mode", () => {
    // A release copy ordered above the dev script in Tampermonkey starts first
    document.documentElement.setAttribute(runningAttribute, 'trueachievements-extras.user.js');
    sessionStorage.setItem(scriptOffKey, captureModeValue);
    onTestFinished(() => sessionStorage.removeItem(scriptOffKey));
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

  test('should start capture mode with the script still running when the key says capture-on', () => {
    sessionStorage.setItem(scriptOffKey, captureWithScriptValue);
    onTestFinished(() => sessionStorage.removeItem(scriptOffKey));
    const started = vi.spyOn(captureMode, 'startCaptureMode').mockReturnValue(() => {});

    switchScriptOff();

    expect(started).toHaveBeenCalledOnce();
    expect(document.documentElement.hasAttribute(runningAttribute)).toBe(false);
    expect(claimPage()).toBe(true);
  });

  test('should leave the page alone without the key', () => {
    switchScriptOff();

    expect(document.documentElement.hasAttribute(runningAttribute)).toBe(false);
    expect(claimPage()).toBe(true);
  });
});
