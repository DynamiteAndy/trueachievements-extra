import { find, setHtml } from '@ta-x-test';

import {
  blankGamer,
  checkNoGamer,
  placeholderPicture,
  readGamer,
  rememberedGamerKey,
  removeGamer,
  standInGamers
} from './gamer';

describe('dev/capture/gamer', () => {
  // The places a signed-in page shows the gamer, as seen live: the header's link, the avatar's alt, links holding the
  // id and the tag, the tag as text, the progress image's address
  const signedIn =
    '<header><a class="gamer-page" href="/gamer/Some+Gamer">Some Gamer</a>' +
    '<img alt="Some Gamer" src="/a.png"></header>' +
    '<main><a href="/gamer/SomeGamer/achievements">mine</a>' +
    '<a href="/comparegamers.aspx?gamerid=12345&amp;x=123456">vs</a>' +
    '<a href="/gamer/Some%20Gamer/games">games</a><span>some gamer won it</span>' +
    '<img src="https://img.trueachievements.com/game/77/12345.png"><p>Achievement 412345 stays</p></main>';
  const parsed = (html: string): Document => new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');

  beforeEach(() => {
    // At the tests' own address, where the header test's setHtml leaves it: the cookie is set, read and cleared there
    setHtml('@ta-x-test-views/empty.html');
    document.body.innerHTML = signedIn;
    document.cookie = 'GamerID=12345';
    onTestFinished(() => {
      document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    });
  });

  test("should read the gamer's id from the site's cookie and their tag in each form from the header", () => {
    expect(readGamer(document)).toEqual({
      id: '12345',
      tags: ['Some%20Gamer', 'Some+Gamer', 'Some Gamer', 'SomeGamer']
    });
  });

  // The site's real header: the tag as its link to the gamer's page writes it, checked against the name shown beside
  // the avatar, so the spec doesn't hold the captured gamer's tag
  test("should read the gamer's tag from the site's signed-in header", () => {
    setHtml('@ta-x-test-views/home-page/header-signed-in.html');
    const shown = find('header .info > span').textContent.trim();
    const forms = [shown, shown.replaceAll(' ', ''), shown.replaceAll(' ', '+'), encodeURIComponent(shown)];

    const { id, tags } = readGamer(document);

    expect([id, [...tags].sort()]).toEqual(['12345', [...new Set(forms)].sort()]);
  });

  test('should replace the gamer everywhere in the copy, leaving numbers that only contain the id', () => {
    const copy = parsed(signedIn);

    expect(removeGamer(copy, readGamer(document))).toBe(8);
    const html = copy.body.innerHTML;
    expect(html).not.toMatch(/some ?gamer|some(%20|\+)gamer|(?<!\d)12345(?!\d)/i);
    expect(html).toContain('<a href="/gamer/Gamertag/achievements">');
    expect(html).toContain('<img alt="Gamertag"');
    expect(html).toContain('/game/77/0.png');
    expect(html).toContain('x=123456');
    expect(html).toContain('Achievement 412345 stays');
    expect(() => checkNoGamer(html, readGamer(document))).not.toThrow();
  });

  test('should replace the gamertag only as a whole word, leaving words and names that contain it', () => {
    const copy = parsed(
      '<p>Awesome Gamer posted</p><a href="/gamer/SomeGamers">a gamer whose tag starts with it</a><p>Some Gamer2</p>' +
        "<p>Some Gamer, Some Gamer's</p>"
    );

    expect(removeGamer(copy, readGamer(document))).toBe(2);
    expect(copy.body.innerHTML).toBe(
      '<p>Awesome Gamer posted</p><a href="/gamer/SomeGamers">a gamer whose tag starts with it</a><p>Some Gamer2</p>' +
        "<p>Gamertag, Gamertag's</p>"
    );
  });

  test('should refuse a capture that still holds the gamer', () => {
    expect(() => checkNoGamer('<p>Some Gamer</p>', readGamer(document))).toThrow('nothing was saved');
    expect(() => checkNoGamer('<a href="?gamerid=12345">', readGamer(document))).toThrow('nothing was saved');
  });

  test('should have nothing to replace on a signed-out page', () => {
    document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    setHtml('@ta-x-test-views/home-page/header-signed-out.html');

    expect(readGamer(document)).toEqual({ id: undefined, tags: [] });
    expect(removeGamer(parsed(signedIn), readGamer(document))).toBe(0);
  });

  // A page without the header, such as the walkthrough image upload window, a popup: its images' titles name the
  // uploader, so the tag is read from the window that opened it, or the tab's earlier pages
  describe('a signed-in page without the header', () => {
    beforeEach(() => {
      document.body.innerHTML = '<img title="\'door.png\' uploaded by Some Gamer 01/12/2026">';
    });

    test('should refuse it when the gamertag is nowhere to be read', () => {
      expect(() => readGamer(document)).toThrow('signed in, but the gamertag is nowhere to be read');
    });

    test("should read the tag a page with the header left for the tab, and take it out of the page's titles", () => {
      sessionStorage.setItem(rememberedGamerKey, 'Some+Gamer');

      const gamer = readGamer(document);
      const copy = parsed(document.body.innerHTML);
      removeGamer(copy, gamer);

      expect(copy.body.innerHTML).toBe('<img title="\'door.png\' uploaded by Gamertag 01/12/2026">');
    });

    test('should read the tag from the window that opened it', () => {
      const opener = parsed('<header><a href="/gamer/Some+Gamer">Some Gamer</a></header>');
      vi.spyOn(window, 'opener', 'get').mockReturnValue({ document: opener });

      expect(readGamer(document).tags).toContain('Some Gamer');
    });

    test('should leave a remembered tag unused once signed out', () => {
      sessionStorage.setItem(rememberedGamerKey, 'Some+Gamer');
      document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';

      expect(readGamer(document)).toEqual({ id: undefined, tags: [] });
    });
  });

  test("should remember the tag read from the header for the tab's pages without one", () => {
    readGamer(document);

    expect(sessionStorage.getItem(rememberedGamerKey)).toBe('Some+Gamer');
  });

  test("should blank the signed-in reader's panel, score and picture, and say whether there were any", () => {
    const copy = parsed(
      '<nav class="nav-primary"><div class="gamer"><div class="image"><img src="/imagestore/1.jpg" alt="Gamertag"></div>' +
        '<div class="info"><span>Gamertag</span><small>1,103,266</small></div></div></nav>' +
        '<div class="nav-gamer"><ul><li>Feed</li></ul></div>'
    );

    expect(blankGamer(copy)).toBe(true);
    expect(copy.body.innerHTML).toBe(
      '<nav class="nav-primary"><div class="gamer"><div class="image"><img alt="Gamertag"></div>' +
        '<div class="info"><span>Gamertag</span><small>0</small></div></div></nav><div class="nav-gamer"></div>'
    );
    expect(blankGamer(parsed('<main>signed out</main>'))).toBe(false);
  });

  describe('other gamers', () => {
    // As the live pages show them: a solution's author, a comment's picture link and byline, a friends stack, the
    // signed-in gamer's own (already Gamertag) picture on their game page, and the game's art beside it
    const page = () =>
      parsed(
        '<div class="pnl-hd game gamer"><div class="img"><img src="/imagestore/0001/1.jpg" alt="Gamertag" width="68">' +
          '</div><img class="art" src="/imagestore/mob/0002/2.jpg" alt="LEGO Pirates" width="48"></div>' +
          '<ul class="posts"><li class="solution"><div class="gamer"><img src="/imagestore/thumbs/3.jpg" ' +
          'srcset="/imagestore/3.jpg 64w" sizes="64px" alt="Some Author" class="rnd">' +
          '<a href="/gamer/Some+Author">Some Author</a></div><div class="body">Thanks @Commenter</div>' +
          '<a href="/gamer/Commenter" class="subcommentimage"><img src="/imagestore/thumbs/4.jpg" alt="Commenter" ' +
          'class="smallicon" width="32"></a>Posted by <a href="/gamer/Commenter">Commenter</a></li></ul>' +
          '<div class="img-stack"><img src="//www.trueachievements.com/imagestore/thumbs/5.jpg" alt="A Friend" ' +
          'title="A Friend" class="smallicon" width="32"></div><a href="/gamer/Gamertag/games">mine</a>'
      );

    test('should give each a stand-in by first appearance, in links, names and alt or title text', () => {
      const copy = page();

      expect(standInGamers(copy)).toEqual({ gamers: 3, pictures: 4 });
      expect([...copy.querySelectorAll('a')].map((link) => `${link.getAttribute('href')} ${link.textContent}`)).toEqual(
        ['/gamer/Gamer+1 Gamer 1', '/gamer/Gamer+2 ', '/gamer/Gamer+2 Gamer 2', '/gamer/Gamertag/games mine']
      );
      expect(find('.img-stack img', copy).getAttribute('title')).toBe('Gamer 3');
    });

    test("should leave names in what gamers wrote, and the game's art", () => {
      const copy = page();
      standInGamers(copy);

      expect([find('.body', copy).textContent, find('.art', copy).getAttribute('src')]).toEqual([
        'Thanks @Commenter',
        '/imagestore/mob/0002/2.jpg'
      ]);
    });

    test("should make every gamer's picture the site's placeholder, small at 32 px and under", () => {
      const copy = page();
      standInGamers(copy);

      expect(
        [...copy.querySelectorAll('img:not(.art)')].map((picture) => [
          picture.getAttribute('src'),
          picture.hasAttribute('srcset') || picture.hasAttribute('sizes')
        ])
      ).toEqual([
        [placeholderPicture.large, false],
        [placeholderPicture.small, false],
        [placeholderPicture.small, false],
        [placeholderPicture.small, false]
      ]);
    });

    // As the manage walkthrough page writes them: plain values, not links
    test("should give a stand-in to a staff page's Created by and Locked by fields and its gamers list", () => {
      const copy = parsed(
        '<input id="txtCreatedByGamerTag" value="Some Author"><input id="txtPageCreatedByGamerTag" value="An Editor">' +
          '<input id="txtLockedByGamerTag" value="Some Author">' +
          '<div id="scrolllstWalkthroughGamers"><table><tr><td class="c1">\nAn Overseer</td>' +
          '<td class="c2">Overseer</td>' +
          '</tr><tr><td class="c1">\nGamertag</td><td class="c2">Owner</td></tr></table></div>'
      );

      expect(standInGamers(copy)).toEqual({ gamers: 3, pictures: 0 });
      expect([
        ...[...copy.querySelectorAll('input')].map((input) => input.getAttribute('value')),
        ...[...copy.querySelectorAll('td')].map((cell) => cell.textContent)
      ]).toEqual(['Gamer 1', 'Gamer 2', 'Gamer 1', '\nGamer 3', 'Overseer', '\nGamertag', 'Owner']);
    });

    test('should change nothing on a page with no gamers', () => {
      expect(standInGamers(parsed('<main><img src="/a.png" alt="A picture"></main>'))).toEqual({
        gamers: 0,
        pictures: 0
      });
    });
  });
});
