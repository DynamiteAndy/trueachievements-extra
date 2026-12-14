import { find, mountInPage, readFixtureDocument, stubResizeObserver, tick } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { CopiedBody } from './CopiedBody';
import { contrast, leastContrast } from './unreadable-colours';

describe('game/shared/guide-sites/CopiedBody/unreadable-colours', () => {
  // Bring it to the wrong fight in TUNIC's two PSNProfiles guides: Tio__Zer0's text in black, and the other guide's
  // highlights in orange, red, blue, purple and gold
  const guideOn = (fixture: string): string =>
    find(
      '[id$="-bring-it-to-the-wrong-fight"] .section-original .fr-view.guide',
      readFixtureDocument(`@ta-x-test-views/psnprofiles-guide/${fixture}`).body
    ).innerHTML;
  const page = 'https://psnprofiles.com/guide/24344-tunic-trophy-guide';

  // The site's post background on each theme
  const backgrounds = { dark: 'rgb(40, 40, 40)', light: 'rgb(255, 255, 255)' };

  const mountHtml = (html: string, theme: keyof typeof backgrounds) => {
    stubResizeObserver();
    const { container, root } = mountInPage(
      <div class="page" data-theme={theme} style={{ backgroundColor: backgrounds[theme] }}>
        <CopiedBody html={html} baseUrl={page} />
      </div>
    );

    const themed = find<HTMLElement>('div.page', container);
    // Kept, so it can still be read once unmounted
    const body = find('.body', container);
    const coloured = (): string[] =>
      [...body.querySelectorAll<HTMLElement>('[data-ta-x-colour]')].map((element) => element.style.color);

    return { themed, coloured, root };
  };
  const mountOn = (fixture: string, theme: keyof typeof backgrounds) => mountHtml(guideOn(fixture), theme);

  test('should leave out black text on the dark theme', () => {
    const { coloured } = mountOn('tunic.html', 'dark');

    expect(coloured().length).toBeGreaterThan(0);
    expect(coloured().every((colour) => colour === '')).toBe(true);
  });

  test('should keep black text on the light theme', () => {
    const { coloured } = mountOn('tunic.html', 'light');

    expect(coloured().length).toBeGreaterThan(0);
    expect(coloured().every((colour) => colour === 'rgb(0, 0, 0)')).toBe(true);
  });

  test("should keep an author's highlight colours that can be read on the dark theme", () => {
    const { coloured } = mountOn('tunic-highlights.html', 'dark');

    expect(new Set(coloured())).toEqual(
      new Set(['rgb(196, 100, 56)', 'rgb(209, 72, 65)', 'rgb(44, 130, 201)', 'rgb(147, 101, 184)', 'rgb(194, 144, 62)'])
    );
  });

  test('should leave out a highlight too light for the light theme, and keep the rest', () => {
    const { coloured } = mountOn('tunic-highlights.html', 'light');

    // Gold on white is about 2.9
    expect(contrast('rgb(194, 144, 62)', backgrounds.light)).toBeLessThan(leastContrast);
    expect(coloured()).toContain('');
    expect(coloured()).not.toContain('rgb(194, 144, 62)');
    expect(coloured()).toContain('rgb(44, 130, 201)');
  });

  test("should bring black text back when the site's theme switches to light, and take it away again on dark", async () => {
    const { themed, coloured } = mountOn('tunic.html', 'dark');
    expect(coloured().every((colour) => colour === '')).toBe(true);

    themed.style.backgroundColor = backgrounds.light;
    themed.dataset.theme = 'light';
    await tick();
    expect(coloured().every((colour) => colour === 'rgb(0, 0, 0)')).toBe(true);

    themed.style.backgroundColor = backgrounds.dark;
    themed.dataset.theme = 'dark';
    await tick();
    expect(coloured().every((colour) => colour === '')).toBe(true);
  });

  test("should wait for the site's background to finish fading to the new theme before checking", async () => {
    const { themed, coloured } = mountOn('tunic.html', 'dark');
    let finishFade = (): void => undefined;
    const fade = { finished: new Promise<void>((resolve) => (finishFade = resolve)) } as unknown as Animation;
    vi.spyOn(themed, 'getAnimations').mockReturnValue([fade]);

    // Mid-fade, the background is still dark
    themed.dataset.theme = 'light';
    await tick();
    expect(coloured().every((colour) => colour === '')).toBe(true);

    themed.style.backgroundColor = backgrounds.light;
    finishFade();
    await tick();
    expect(coloured().every((colour) => colour === 'rgb(0, 0, 0)')).toBe(true);
  });

  test('should leave nothing changed when the body is gone before the fade ends', async () => {
    const { themed, coloured, root } = mountOn('tunic.html', 'dark');
    let finishFade = (): void => undefined;
    const fade = { finished: new Promise<void>((resolve) => (finishFade = resolve)) } as unknown as Animation;
    vi.spyOn(themed, 'getAnimations').mockReturnValue([fade]);

    themed.dataset.theme = 'light';
    await tick();
    await act(() => root.unmount());

    themed.style.backgroundColor = backgrounds.light;
    finishFade();
    await tick();
    expect(coloured().length).toBeGreaterThan(0);
    expect(coloured().every((colour) => colour === '')).toBe(true);
  });

  // No captured guide writes its colours this way, so these are written by hand. The test page leaves a colour as
  // written where a browser computes it as rgb, so the browser's answer stands in
  test.each([
    ['a named colour', 'black', 'rgb(0, 0, 0)', ''],
    ['a named highlight', 'orange', 'rgb(255, 165, 0)', 'rgb(255, 165, 0)']
  ])('should measure %s on the dark theme', (_, written, computed, shown) => {
    const computedStyle = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = computedStyle(element, pseudo);
      return element.tagName === 'SPAN'
        ? new Proxy(style, { get: (target, key) => (key === 'color' ? computed : Reflect.get(target, key)) })
        : style;
    });
    const { coloured } = mountHtml(`<p><span style="color: ${written}">Shrine</span></p>`, 'dark');

    expect(coloured()).toEqual([shown]);
  });

  test.each([
    ['black on white', 'rgb(0, 0, 0)', 'rgb(255, 255, 255)', 21],
    ['the same colour', 'rgb(40, 40, 40)', 'rgb(40, 40, 40)', 1],
    ['black on the dark theme', 'rgb(0, 0, 0)', 'rgb(40, 40, 40)', 1.42]
  ])('should measure the contrast of %s', (_, colour, background, ratio) => {
    expect(contrast(colour, background)).toBeCloseTo(ratio, 2);
  });
});
