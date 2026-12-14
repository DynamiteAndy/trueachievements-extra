import { placeholderPicture } from './gamer';
import { placeholderFill, standInPictures, standInSheets } from './pictures';

describe('dev/capture/pictures', () => {
  const parsed = (html: string): Document => new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');

  describe('standInPictures', () => {
    test("should swap the site's game and achievement pictures for the placeholder", () => {
      const copy = parsed(
        '<picture><source media="(min-width: 768px)" srcset="/imagestore/m/1.jpg 1x">' +
          '<img src="/imagestore/mob/1.jpg" width="48" srcset="/imagestore/m/1.jpg 2x" sizes="48px" alt="Game"></picture>' +
          '<img src="/gameimagesm/X_0.jpg" width="450" srcset="/gameimagem/X_0.jpg 2x" alt="Banner">' +
          '<img src="/gameimage/X_0.jpg" alt="DLC">' +
          '<img src="/imagestore/s/2.jpg" width="32" alt="Small">'
      );

      expect(standInPictures(copy)).toBe(4);
      expect(
        [...copy.querySelectorAll('img')].map((image) => [image.getAttribute('src'), image.hasAttribute('srcset')])
      ).toEqual([
        [placeholderPicture, false],
        [placeholderPicture, false],
        [placeholderPicture, false],
        [placeholderPicture, false]
      ]);
      expect(copy.querySelector('img[sizes]')).toBeNull();
      expect(copy.querySelector('source')).toBeNull();
    });

    test("should give an article's picture its own shape where the markup gives another", () => {
      const copy = parsed('<img src="/customimages/r/1.jpg" width="420" height="236" alt="Box Art">');
      standInPictures(copy, new Map([['/customimages/r/1.jpg', { width: 420, height: 595 }]]));
      expect(copy.querySelector('img')?.getAttribute('height')).toBe('595');
    });

    // So screenshots and box art keep their boxes: the placeholder copy that takes its shape from them
    test("should swap an article's pictures for the placeholder that takes their width and height", () => {
      const copy = parsed(
        '<picture><source srcset="/imgs/l/1/a.jpg 820w"><img src="/imgs/r/1/a.jpg" width="420" height="236" ' +
          'srcset="/imgs/r/1/a.jpg 420w, /imgs/l/1/a.jpg 820w" sizes="420px" alt="Header"></picture>' +
          '<img src="/customimages/r/024028.jpg" width="420" height="236" alt="Box Art">' +
          '<img src="https://www.trueachievements.com/contentimages/1-sm.jpg" width="84" height="126" alt="Game">' +
          '<img src="https://ip.trueachievements.com/remote/store-images.s-microsoft.com/image/apps.1?width=70" ' +
          'width="84" height="126" alt="Game">' +
          '<img src="/images/staff/ta-1-48.jpg" alt="Author">'
      );

      expect(standInPictures(copy)).toBe(5);
      expect(
        [...copy.querySelectorAll('img')].map((image) => [image.getAttribute('src'), image.getAttribute('width')])
      ).toEqual([
        [placeholderFill, '420'],
        [placeholderFill, '420'],
        [placeholderFill, '84'],
        [placeholderFill, '84'],
        [placeholderPicture, null]
      ]);
      expect(copy.querySelector('img[srcset], img[sizes], source')).toBeNull();
    });

    // Flags, icons, a guide site's pictures, a video's thumbnail and the placeholder itself
    test("should leave the site's other pictures and other sites' alone", () => {
      const markup =
        '<img src="/sprites/flags/single-player.png" alt="Single player">' +
        '<img src="/images/placeholder/thumb-ta.svg" alt="Gamer 1">' +
        '<img src="https://www.xboxachievements.com/imagestore/1.jpg" alt="Guide">' +
        '<img src="https://ip.trueachievements.com/remote/img.youtube.com%2Fvi%2Fa%2Fhqdefault.jpg?width=640" alt="Video">' +
        '<picture><source srcset="/images/a.webp"><img src="/images/a.png" alt="Icon"></picture>';
      const copy = parsed(markup);

      expect(standInPictures(copy)).toBe(0);
      expect(copy.body.innerHTML).toBe(markup);
    });

    // So each shows the top of the one-picture placeholder sheet standInSheets swaps in
    test("should place a list's achievement picture tiles at the top of their sheet", () => {
      const copy = parsed(
        '<ul><li style="--t:31"><span class="sms1  tile"> </span><i class="flg-40000100"></i></li>' +
          '<li style="--t:4"><span class="sms2 tile"> </span></li></ul>'
      );

      expect(standInPictures(copy)).toBe(2);
      expect(
        [...copy.querySelectorAll<HTMLElement>('.tile')].map((tile) => tile.style.getPropertyValue('--t'))
      ).toEqual(['0', '0']);
      expect(copy.body.innerHTML).toContain('<i class="flg-40000100"></i>');
    });
  });

  describe('standInSheets', () => {
    test("should swap the sheets of a game's achievement pictures for the placeholder, leaving its flags'", () => {
      const css =
        '.sms1 { background-image: url("/smaps/1522_G3915_1_1.jpg"); }\n' +
        '.sms2{background-image:url(https://www.trueachievements.com/smaps/8660_G7_2_42.jpg)}\n' +
        '[class^="flg"] { background-image: url("/smaps/12328_G3915_2.png"); }';

      expect(standInSheets(css)).toBe(
        `.sms1 { background-image: url("${placeholderPicture}"); }\n` +
          `.sms2{background-image:url("${placeholderPicture}")}\n` +
          '[class^="flg"] { background-image: url("/smaps/12328_G3915_2.png"); }'
      );
    });
  });
});
