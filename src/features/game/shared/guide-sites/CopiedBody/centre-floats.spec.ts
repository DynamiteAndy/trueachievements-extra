import { find, readFixtureDocument } from '@ta-x-test';

import { centreFloats } from './centre-floats';

describe('game/shared/guide-sites/CopiedBody/centre-floats', () => {
  // Where things are on screen (happy-dom lays nothing out): the picture's box at `top`, `height` tall (its top
  // margin included in `top`, as a browser measures it), and the text it sits beside ending at `textBottom`
  const placeOnScreen = (
    picture: Element,
    { top, height, textBottom }: { top: number; height: number; textBottom: number | ((margin: number) => number) }
  ) => {
    const marginOf = () => Number.parseFloat((picture as HTMLElement).style.marginTop) || 0;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return this === picture ? DOMRect.fromRect({ y: top + marginOf(), height }) : DOMRect.fromRect({});
    });
    const beside = vi.spyOn(Range.prototype, 'getBoundingClientRect').mockImplementation(function (this: Range) {
      return DOMRect.fromRect({ y: 0, height: typeof textBottom === 'number' ? textBottom : textBottom(marginOf()) });
    });
    return beside;
  };

  // Gears of War's review on XboxAchievements: a picture box between two paragraphs
  const gearsOfWar = (): Element =>
    find('.list__descr', readFixtureDocument('@ta-x-test-views/xbox-achievements-review/gears-of-war.html').body);
  // GTA 6's: a picture alone in its own paragraph, the text beside it the next paragraph
  const gta6 = (): Element =>
    find('.list__descr', readFixtureDocument('@ta-x-test-views/xbox-achievements-review/gta-6.html').body);

  test.each([
    { name: 'a picture box between paragraphs', body: gearsOfWar },
    { name: 'a picture alone in its own paragraph', body: gta6 }
  ])("should move $name down to the middle of the paragraph it's beside", ({ body }) => {
    const text = body();
    const picture = find<HTMLElement>('.image-style-align-right', text);
    const beside = placeOnScreen(picture, { top: 100, height: 200, textBottom: 500 });

    centreFloats(text);

    // The paragraph leaves 200 under the picture: half of it goes above, and the lines beside that space run the full
    // width
    expect(picture.style.marginTop).toBe('100px');
    expect(picture.style.shapeOutside).toBe('inset(100px 0 0 0)');
    // Measured against the paragraph after it, then again to check it stays put
    const paragraph = expect.stringMatching(/^(The storyline takes place|In\sGTA VI, you take control)/);
    expect(beside.mock.contexts.map((range) => String(range).slice(0, 30))).toEqual([paragraph, paragraph]);
  });

  test('should keep a picture where it is when measured again, its margin counted as space above it', () => {
    const text = gearsOfWar();
    const picture = find<HTMLElement>('.image-style-align-right', text);
    placeOnScreen(picture, { top: 100, height: 200, textBottom: 500 });

    centreFloats(text);
    centreFloats(text);

    expect(picture.style.marginTop).toBe('100px');
  });

  test('should measure a picture again after moving it, as the lines above it then run the full width', () => {
    const text = gearsOfWar();
    const picture = find<HTMLElement>('.image-style-align-right', text);
    // Moved down 100, two lines run above it, so the paragraph ends 44 higher
    placeOnScreen(picture, { top: 100, height: 200, textBottom: (margin) => (margin >= 60 ? 456 : 500) });

    centreFloats(text);

    expect(picture.style.marginTop).toBe('78px');
  });

  test.each([{ from: 0 }, { from: 40 }, { from: 51 }])(
    'should keep the higher place for a picture whose middle flips between two (from $from)',
    ({ from }) => {
      const text = gearsOfWar();
      const picture = find<HTMLElement>('.image-style-align-right', text);
      picture.style.marginTop = from ? `${from}px` : '';
      // Moved past 45, a line runs above it, so the paragraph ends 22 higher and its middle is back at 40 (Gears of War
      // 2's review on TrueAchievements)
      placeOnScreen(picture, { top: 100, height: 200, textBottom: (margin) => (margin >= 45 ? 380 : 402) });

      centreFloats(text);
      centreFloats(text);

      expect(picture.style.marginTop).toBe('40px');
      expect(picture.style.shapeOutside).toBe('inset(40px 0 0 0)');
    }
  );

  test('should leave a picture taller than the text beside it at the top', () => {
    const text = gearsOfWar();
    const picture = find<HTMLElement>('.image-style-align-right', text);
    picture.style.marginTop = '40px';
    picture.style.shapeOutside = 'inset(40px 0 0 0)';
    placeOnScreen(picture, { top: 100, height: 200, textBottom: 250 });

    centreFloats(text);

    expect(picture.style.marginTop).toBe('');
    expect(picture.style.shapeOutside).toBe('');
  });

  test('should leave a picture with no text after it where it is', () => {
    const text = gearsOfWar();
    const picture = find<HTMLElement>('.image-style-align-right', text);
    [...text.querySelectorAll('p')].at(-1)?.remove();
    placeOnScreen(picture, { top: 100, height: 200, textBottom: 500 });

    centreFloats(text);

    expect(picture.style.marginTop).toBe('');
  });
});
