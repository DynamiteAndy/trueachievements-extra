import { find, setHtml } from '@ta-x-test';

import { checkNoGamer, readGamer, removeGamer } from './gamer';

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
});
