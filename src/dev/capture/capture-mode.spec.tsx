import { logger } from '@ta-x-lib';
import { find, setHtml, stillParsing, stubPageFetch, withoutBody } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { captureEvent, captureResultAttribute, runCapture, startCaptureMode } from './capture-mode';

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
