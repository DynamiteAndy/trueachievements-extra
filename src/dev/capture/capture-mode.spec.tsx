import { httpIntercept } from '@ta-x-fetch';
import { logger } from '@ta-x-lib';
import { find, setHtml, stillParsing, stubPageFetch, withoutBody } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { runningAttribute } from '../../claim-page';

import { forOursKey } from './capture';
import {
  captureEvent,
  captureResultAttribute,
  recordEvent,
  recordOnLoadKey,
  runCapture,
  runRecord,
  startCaptureMode
} from './capture-mode';
import { rememberedGamerKey } from './gamer';

describe('capture-mode', () => {
  // The download itself: a link clicked, recorded instead
  const downloads: string[] = [];
  beforeEach(() => {
    setHtml('@ta-x-test-views/empty.html', { url: 'https://www.trueachievements.com/game/X/reviews' });
    document.body.innerHTML = '<main><article class="newsitem"><p>Review</p></article></main>';
    const sheet = document.createElement('style');
    sheet.textContent = '.newsitem { color: red; }';
    document.head.appendChild(sheet);
    onTestFinished(() => sheet.remove());
    vi.spyOn(logger, 'warn').mockImplementation(() => {});
    downloads.length = 0;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download);
    });
    onTestFinished(() => document.documentElement.removeAttribute(captureResultAttribute));
  });

  test('should download the capture and leave what it did on <html>', async () => {
    const result = await runCapture(() => ({ name: 'review', note: 'A review.', keep: ['.newsitem'] }));

    expect(downloads).toEqual(['review.html']);
    expect(result).toMatch(/^saved review\.html \(\d+ KB\) to the downloads$/);
    expect(document.documentElement.getAttribute(captureResultAttribute)).toBe(result);
  });

  test('should say why it captured nothing, and download nothing', async () => {
    const result = await runCapture(() => ({ name: 'review', note: 'A review.', keep: ['.missing'] }));

    expect(downloads).toEqual([]);
    expect(result).toBe('not captured: nothing matches .missing');
  });

  test('should capture the server HTML of the address it names, or say why it read none', async () => {
    stubPageFetch(
      async () => new Response('<html><body><aside class="sidebar"><p class="newsitem">Side</p></aside></body></html>')
    );

    const saved = await runCapture(() => ({
      name: 'side',
      note: 'Its side column.',
      keep: ['.sidebar'],
      server: '?sbonly=1'
    }));
    const refused = await runCapture(() => ({ name: 'side', note: 'n', server: 'https://example.com/' }));

    expect([saved, downloads]).toEqual([expect.stringMatching(/^saved side\.html/), ['side.html']]);
    expect(refused).toBe('not captured: server HTML is read from this site only, not https://example.com');
  });

  test("should take the last capture's result off <html> while the next one reads its server HTML", async () => {
    await runCapture(() => ({ name: 'review', note: 'A review.', keep: ['.missing'] }));
    let answer = (): void => {};
    stubPageFetch(
      () =>
        new Promise<Response>((resolve) => {
          answer = () => resolve(new Response('<html><body><p class="newsitem">Side</p></body></html>'));
        })
    );

    const running = runCapture(() => ({ name: 'side', note: 'Its side column.', keep: ['p'], server: '?sbonly=1' }));

    expect(document.documentElement.hasAttribute(captureResultAttribute)).toBe(false);
    answer();
    const result = await running;
    expect(document.documentElement.getAttribute(captureResultAttribute)).toBe(result);
  });

  test('should leave the CSS our components use with the script running, for the next capture with it off', async () => {
    onTestFinished(() => localStorage.removeItem(forOursKey));
    const sheet = document.createElement('style');
    sheet.textContent = '.button { color: green; }';
    document.head.appendChild(sheet);
    onTestFinished(() => sheet.remove());
    document.documentElement.setAttribute(runningAttribute, 'trueachievements-extras.dev.user.js');
    document.body.insertAdjacentHTML('beforeend', '<div class="ta-x-extra-reviews"><a class="button">More</a></div>');

    const read = await runCapture(() => ({ name: 'review', note: 'A review.', keep: ['.newsitem'] }));
    document.documentElement.removeAttribute(runningAttribute);
    find('.ta-x-extra-reviews').remove();
    const saved = await runCapture(() => ({ name: 'review', note: 'A review.', keep: ['.newsitem'] }));
    const again = await runCapture(() => ({ name: 'review', note: 'A review.', keep: ['.newsitem'] }));

    expect(read).toBe(
      'read the site selectors our components use, 1 with earlier reads of this page: show the next state and read' +
        ' again, or capture this page in a tab with the script off (ta-x-script-off set to capture) within the hour'
    );
    expect(saved).toMatch(/^saved review\.html \(\d+ KB\) to the downloads, with the CSS our components use$/);
    // Used once
    expect(again).toMatch(/^saved review\.html \(\d+ KB\) to the downloads$/);
    expect(downloads).toEqual(['review.html', 'review.html']);
  });

  test('should keep what was left for our components when the capture fails, for the next try', async () => {
    onTestFinished(() => localStorage.removeItem(forOursKey));
    localStorage.setItem(forOursKey, JSON.stringify({ page: '/game/X/reviews', at: Date.now(), selectors: ['.x'] }));

    await runCapture(() => ({ name: 'review', note: 'A review.', keep: ['.missing'] }));

    expect(localStorage.getItem(forOursKey)).not.toBeNull();
  });

  test("should record the site's answers when the console command asks, and save them under the name given", async () => {
    await act(() => {
      onTestFinished(startCaptureMode());
    });

    document.dispatchEvent(new CustomEvent(recordEvent, { detail: JSON.stringify({ match: '/ajaxfunctions' }) }));
    await vi.waitFor(() =>
      expect(document.documentElement.getAttribute(captureResultAttribute)).toBe(
        'recording answers to addresses with "/ajaxfunctions"'
      )
    );
    await httpIntercept.applyResponseListeners(
      new Request('https://www.trueachievements.com/ajaxfunctions.aspx/X'),
      new Response('{}')
    );
    document.dispatchEvent(new CustomEvent(recordEvent, { detail: JSON.stringify({ save: 'answers' }) }));

    await vi.waitFor(() => expect(downloads).toEqual(['answers.json']));
    expect(document.documentElement.getAttribute(captureResultAttribute)).toBe(
      'saved answers.json (1 answer) to the downloads'
    );
  });

  test('should start recording as capture mode starts when the tab asks for it, once', async () => {
    sessionStorage.setItem(recordOnLoadKey, '/true-api');
    await act(() => {
      onTestFinished(startCaptureMode());
    });

    await vi.waitFor(() =>
      expect(document.documentElement.getAttribute(captureResultAttribute)).toBe(
        'recording answers to addresses with "/true-api"'
      )
    );
    expect(sessionStorage.getItem(recordOnLoadKey)).toBeNull();
    await httpIntercept.applyResponseListeners(
      new Request('https://www.trueachievements.com/true-api/livehtml/x', { method: 'POST', body: '{}' }),
      new Response('{}')
    );
    expect(await runRecord(() => ({ save: 'answers' }))).toBe('saved answers.json (1 answer) to the downloads');
  });

  test('should say why it saved no recording', async () => {
    expect(await runRecord(() => ({ save: 'answers' }))).toBe('not recorded: nothing is being recorded');
    await runRecord(() => ({ match: '' }));
    expect(await runRecord(() => ({ save: 'a/b' }))).toBe(
      'not recorded: name the file with letters, digits, dots and dashes, not "a/b"'
    );
    expect(await runRecord(() => ({ save: 'a' }))).toBe('saved a.json (0 answers) to the downloads');
  });

  test('should say the console command was not JSON, in place of the last result', async () => {
    await act(() => {
      onTestFinished(startCaptureMode());
    });
    document.documentElement.setAttribute(captureResultAttribute, 'the last result');

    document.dispatchEvent(new CustomEvent(recordEvent, { detail: '{ match: ' }));

    await vi.waitFor(() =>
      expect(document.documentElement.getAttribute(captureResultAttribute)).toMatch(/^not recorded: /)
    );
  });

  test('should add the panel to the page, and capture when the console command asks with JSON', async () => {
    await act(() => {
      onTestFinished(startCaptureMode());
    });

    expect(find('.ta-x-capture').textContent).toBe('Capture page');

    document.dispatchEvent(
      new CustomEvent(captureEvent, { detail: JSON.stringify({ name: 'review', note: 'A review.', keep: ['main'] }) })
    );

    await vi.waitFor(() => expect(downloads).toEqual(['review.html']));
  });

  describe('signed in', () => {
    beforeEach(() => {
      document.cookie = 'GamerID=12345';
      sessionStorage.removeItem(rememberedGamerKey);
      onTestFinished(() => {
        document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        sessionStorage.removeItem(rememberedGamerKey);
      });
    });

    // For the tab's pages without the header, such as the image upload window
    test('should keep the gamertag from the header for the tab when it starts', async () => {
      document.body.insertAdjacentHTML('afterbegin', '<header><a href="/gamer/Some+Gamer">Some Gamer</a></header>');

      await act(() => {
        onTestFinished(startCaptureMode());
      });

      expect(sessionStorage.getItem(rememberedGamerKey)).toBe('Some+Gamer');
    });

    // Refused at capture instead
    test('should still add the panel on a page without the header', async () => {
      await act(() => {
        onTestFinished(startCaptureMode());
      });

      expect([find('.ta-x-capture').textContent, sessionStorage.getItem(rememberedGamerKey)]).toEqual([
        'Capture page',
        null
      ]);
    });
  });

  test('should take the panel away and stop answering the console command once stopped', async () => {
    let stop = (): void => {};
    await act(() => {
      stop = startCaptureMode();
    });

    expect(find('.ta-x-capture').textContent).toBe('Capture page');

    await act(() => stop());
    document.dispatchEvent(
      new CustomEvent(captureEvent, { detail: JSON.stringify({ name: 'review', note: 'A review.', keep: ['main'] }) })
    );

    expect([document.querySelector('.ta-x-capture-host'), downloads]).toEqual([null, []]);
  });

  // script-off.ts starts capture mode at document-start, before the page has a body
  test('should wait for the page to finish parsing before adding the panel', async () => {
    const putBodyBack = withoutBody();
    const finishParsing = stillParsing();

    await act(() => {
      onTestFinished(startCaptureMode());
    });
    putBodyBack();

    expect(document.querySelector('.ta-x-capture')).toBeNull();

    await act(() => finishParsing());

    expect(find('.ta-x-capture').textContent).toBe('Capture page');
  });
});
