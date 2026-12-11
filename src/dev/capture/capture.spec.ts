import { find, stubPageFetch, useFakeTimers } from '@ta-x-test';

import { capturePage, parseFields, readServerPage } from './capture';
import * as gamerModule from './gamer';

describe('dev/capture/capture', () => {
  const page = 'https://www.trueachievements.com/game/X/reviews';

  // The page under test: a review, a panel of ours, and the site's sheet
  beforeEach(() => {
    window.location.href = page;
    document.body.className = 'ta';
    document.body.innerHTML =
      '<header>menu</header><main><article class="newsitem"><p>Review</p></article></main>' +
      '<div class="ta-x-capture-host"><button>Capture page</button></div>';
    const sheet = document.createElement('style');
    sheet.textContent = 'body.ta .newsitem { color: red; } header { color: blue; }';
    document.head.appendChild(sheet);
    onTestFinished(() => {
      sheet.remove();
      document.body.className = '';
    });
  });

  test('should save the condensed page with its header and the site CSS it matches inlined', () => {
    useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 7) });

    const { name, html } = capturePage(document, { name: 'review', note: 'A review.', keep: ['.newsitem'] });

    expect(name).toBe('review');
    expect(html).toBe(
      [
        '<!--',
        `  ${page}, captured 2026-12-07.`,
        '  A review.',
        '  Site CSS: the 1 of its 2 rules that match, each with only its selectors that match.',
        '-->',
        '<html>',
        '  <head>',
        '    <style data-ta-x-site-css>',
        '/* body class: "ta" */',
        'body.ta .newsitem { color: red; }',
        '    </style>',
        '  </head>',
        '  <body>',
        '    <main><article class="newsitem"><p>Review</p></article></main>',
        '  </body>',
        '</html>',
        ''
      ].join('\n')
    );
  });

  test('should save a page whose address holds the signed-in gamer, with them replaced in the header too', () => {
    window.location.href = 'https://www.trueachievements.com/gamer/Some+Gamer/gamecollection?gamerid=12345';
    document.cookie = 'GamerID=12345';
    document.body.insertAdjacentHTML('afterbegin', '<header><a href="/gamer/Some+Gamer">Some Gamer</a></header>');
    onTestFinished(() => {
      document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    });

    const { html } = capturePage(document, { name: 'collection', note: 'A collection.', keep: ['.newsitem'] });

    expect(html).toContain('  https://www.trueachievements.com/gamer/Gamertag/gamecollection?gamerid=0, captured');
    expect(html).not.toMatch(/some ?gamer|some(%20|\+)gamer|12345/i);
  });

  // A signed-in page with the gamer in the part kept: the review's author, linked, and their id
  const signIn = (): void => {
    document.cookie = 'GamerID=12345';
    document.body.insertAdjacentHTML('afterbegin', '<header><a href="/gamer/Some+Gamer">Some Gamer</a></header>');
    find('.newsitem p').insertAdjacentHTML('beforeend', ' by <a href="/gamer/SomeGamer">Some Gamer</a> (12345)');
    onTestFinished(() => {
      document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    });
  };

  test('should replace the signed-in gamer in what it keeps, and say so in the header', () => {
    signIn();

    const { html } = capturePage(document, { name: 'review', note: 'A review.', keep: ['.newsitem'] });

    expect(html).toContain('<p>Review by <a href="/gamer/Gamertag">Gamertag</a> (0)</p>');
    expect(html).toContain("  The signed-in gamer's id and gamertag replaced throughout (0, Gamertag).\n");
    expect(html).not.toMatch(/some ?gamer|12345/i);
  });

  test('should refuse a capture that still holds the signed-in gamer, saving nothing', () => {
    signIn();
    // As though a refactor dropped the replacement, or the gamer showed somewhere it doesn't reach
    vi.spyOn(gamerModule, 'removeGamer').mockReturnValue(0);

    expect(() => capturePage(document, { name: 'review', note: 'A review.', keep: ['.newsitem'] })).toThrow(
      'nothing was saved'
    );
  });

  test('should refuse a signed-in page with no keep list, by its cookie or its header', () => {
    signIn();

    expect(() => capturePage(document, { name: 'review', note: 'A review.' })).toThrow(
      'a signed-in page needs a keep list'
    );
    document.cookie = 'GamerID=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    expect(() => capturePage(document, { name: 'review', note: 'A review.', keep: [] })).toThrow(
      'a signed-in page needs a keep list'
    );
    find('header').remove();
    expect(capturePage(document, { name: 'review', note: 'A review.' }).html).toContain('<p>Review by');
  });

  test('should leave the page itself as it was', () => {
    const before = document.body.innerHTML;

    capturePage(document, { name: 'review', note: 'A review.', keep: ['.newsitem'] });

    expect(document.body.innerHTML).toBe(before);
  });

  // What a feature that fetches the page reads: the server's markup, before the site's scripts change it
  test("should save a page of the site as its server sends it, from its address, with the page's CSS", async () => {
    useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 10) });
    const pageFetch = stubPageFetch(
      async () =>
        new Response('<html><body class="ta"><article class="newsitem nv"><p>Server review</p></article></body></html>')
    );

    const read = await readServerPage(document, '?sbonly=1');
    const { html } = capturePage(
      document,
      { name: 'side', note: 'Its side column.', keep: ['.newsitem'], server: '?sbonly=1' },
      read
    );

    expect(pageFetch).toHaveBeenCalledExactlyOnceWith(`${page}?sbonly=1`);
    expect(html.split('\n').slice(1, 3)).toEqual([
      `  ${page}?sbonly=1, captured 2026-12-10, as the server sent it (before the site's scripts).`,
      '  Its side column.'
    ]);
    expect(html).toContain('<article class="newsitem nv"><p>Server review</p></article>');
    expect(html).toContain('body.ta .newsitem { color: red; }');
  });

  test('should read server HTML from this site only, and not from an address that answers with an error', async () => {
    stubPageFetch(async () => new Response('Not found', { status: 404 }));

    await expect(readServerPage(document, 'https://example.com/')).rejects.toThrow(
      'server HTML is read from this site only, not https://example.com'
    );
    await expect(readServerPage(document, '/game/Y/reviews')).rejects.toThrow(
      'https://www.trueachievements.com/game/Y/reviews answered 404'
    );
  });

  test('should refuse server HTML that a redirect brought from another site, and name the page it ended at', async () => {
    // A fetch's answer gives the address it ended at, after any redirect
    const endingAt = (url: string, body = ''): Response => {
      const response = new Response(body);
      Object.defineProperty(response, 'url', { value: url });
      return response;
    };
    stubPageFetch(async () => endingAt('https://example.com/elsewhere'));

    await expect(readServerPage(document, '/game/Y/reviews')).rejects.toThrow(
      'server HTML is read from this site only, not https://example.com'
    );

    stubPageFetch(async () => endingAt('https://www.trueachievements.com/game/Z/reviews', '<p>Z</p>'));
    const { url, source } = await readServerPage(document, '/game/Y/reviews');

    expect([url, source.body.innerHTML]).toEqual(['https://www.trueachievements.com/game/Z/reviews', '<p>Z</p>']);
  });

  test('should refuse a capture without a file name or a note', () => {
    expect(() => capturePage(document, { name: 'game-reviews/x', note: 'A review.' })).toThrow('name the file');
    expect(() => capturePage(document, { name: 'review', note: ' ' })).toThrow('a note is needed');
  });

  test("should read the panel's fields: selectors a line, names a line or comma-separated, rows as selector = i,j", () => {
    expect(
      parseFields({
        name: ' review ',
        note: 'A review.',
        keep: '.newsitem\n\naside .a, aside .b',
        rows: 'ul.posts > li = 0, 2',
        keepHidden: 'a, b\nc',
        keepQuery: '',
        server: ' ?sbonly=1 '
      })
    ).toEqual({
      name: 'review',
      note: 'A review.',
      keep: ['.newsitem', 'aside .a, aside .b'],
      rows: [{ selector: 'ul.posts > li', indices: [0, 2] }],
      keepHidden: ['a', 'b', 'c'],
      keepQuery: [],
      server: '?sbonly=1'
    });
    expect(() =>
      parseFields({ name: 'r', note: 'n', keep: '', rows: 'ul.posts > li', keepHidden: '', keepQuery: '', server: '' })
    ).toThrow('rows take "<selector> = <i,j,…>"');
  });
});
