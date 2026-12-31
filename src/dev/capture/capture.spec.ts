import { challengeRetryMs } from '@ta-x-fetch';
import { find, stubPageFetch, useFakeTimers } from '@ta-x-test';

import { runningAttribute, scriptOffMark } from '../../claim-page';
import stickyHeader from '../../features/all-pages/sticky-header/styles';
import gameShared from '../../features/game/shared/styles';
import hoverable from '../../features/game/walkthrough/hoverable-paragraphs/styles';
import salesAds from '../../features/news/sales/hide-ad-rows/styles';
import skipTables from '../../features/news/sales/skip-off-screen-tables/styles';
import editPage from '../../features/staff/walkthrough/edit-walkthrough-page/styles';
import manage from '../../features/staff/walkthrough/manage-walkthrough/styles';
import staff from '../../features/staff/walkthrough/styles';
import walkthroughPage from '../../features/staff/walkthrough/walkthrough-page/styles';
import { slideClasses } from '../../page/sticky/slide-classes';
import stickyUnder from '../../page/sticky/styles';
import { hideClass } from '../../ui/constants';

import {
  capturePage,
  forOursKey,
  leaveSelectorsForOurs,
  parseFields,
  readServerPage,
  selectorsLeftForOurs,
  siteClassesWeAdd,
  siteTags
} from './capture';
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
        '  Site CSS: the 1 of its 2 rules that match (both themes), each with only its selectors that match; fonts and' +
          ' animations whole.',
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

    expect(pageFetch).toHaveBeenCalledExactlyOnceWith(`${page}?sbonly=1`, undefined);
    expect(html.split('\n').slice(1, 3)).toEqual([
      `  ${page}?sbonly=1, captured 2026-12-10, as the server sent it (before the site's scripts).`,
      '  Its side column.'
    ]);
    expect(html).toContain('<article class="newsitem nv"><p>Server review</p></article>');
    expect(html).toContain('body.ta .newsitem { color: red; }');
  });

  // Another page type's server HTML: its own sheets and body class, not those of the page the capture runs on
  test('should save server HTML of another page with its own CSS, fetched from this site, and its own body class', async () => {
    const pageFetch = stubPageFetch(async (input) =>
      (input instanceof Request ? input.url : input.toString()).endsWith('.css')
        ? new Response('.newsitem p { background: url(../img/p.png); } .gone { color: blue; }')
        : new Response(
            '<html><head><link rel="stylesheet" href="/vcss/1/news.min.css"><link rel="stylesheet" ' +
              'href="https://cdn.example.com/x.css"><style>body.n .newsitem { margin: 0; }</style></head>' +
              '<body class="n"><article class="newsitem"><p>Other</p></article></body></html>'
          )
    );

    const read = await readServerPage(document, '/news/1');
    const { html } = capturePage(
      document,
      { name: 'news', note: 'News.', keep: ['.newsitem'], server: '/news/1' },
      read
    );

    expect(pageFetch).toHaveBeenCalledWith('https://www.trueachievements.com/vcss/1/news.min.css');
    expect(html).toContain('/* body class: "n" */\n.newsitem p { background: url("/vcss/img/p.png"); }\n');
    expect(html).toContain('body.n .newsitem { margin: 0px; }');
    expect(html).not.toContain('color: red');
    expect(html).toContain('Not readable: https://cdn.example.com/x.css.');
  });

  describe('for a story', () => {
    // The page in a tab with the script running: our components on it, and our own stylesheet, besides the site's
    let site: HTMLStyleElement;
    const runScript = (): void => {
      document.documentElement.setAttribute(runningAttribute, 'trueachievements-extras.dev.user.js');
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div class="ta-x-extra-reviews"><div class="ta-x-list"><a class="button">More</a></div></div>' +
          '<div class="hidden-box ta-x-hide"><p>Site</p></div>' +
          '<div class="ta-x-settings-menu ta-x-hide"><div class="menu-box"><span>Menu</span></div></div>' +
          '<header class="ta-x-sticky-header"><a class="logo">Logo</a></header>' +
          '<nav class="ta-x-unlisted"><a class="nav-link">Link</a></nav>' +
          '<div class="jq-toast-wrap ta-x-toast"><p class="toast">Saved</p></div>' +
          '<div class="progress ta-x-leaderboard-links"><span class="bar">Bar</span></div>' +
          '<div class="ta-x-hide"><p class="lone">Site</p></div>' +
          '<div class="picker js-ta-x-picker"><span class="swatch">Swatch</span></div>' +
          '<div class="mce-ta-x-tint"><span class="tint">Tint</span></div>'
      );
      const ours = document.createElement('style');
      ours.className = 'ours';
      ours.textContent = 'body.trueachievement-extras .ta-x-extra-reviews { color: pink; }';
      document.head.append(ours);
    };
    // The same page in a tab with the script off
    const scriptOff = (): void => {
      document.documentElement.removeAttribute(runningAttribute);
      document
        .querySelectorAll(
          '.ta-x-extra-reviews, .hidden-box, .ta-x-settings-menu, header, nav, .jq-toast-wrap, .progress, .ta-x-hide,' +
            ' .picker, .mce-ta-x-tint, style.ours'
        )
        .forEach((element) => {
          element.remove();
        });
    };
    beforeEach(() => {
      site = document.createElement('style');
      site.textContent =
        '.button:hover { color: green; } .unused { color: gray; } .hidden-box p { color: teal; }' +
        ' .menu-box span { color: navy; } button { color: olive; } header .logo { color: maroon; }' +
        ' .toast { color: lime; } .bar { color: aqua; } .lone { color: silver; } .nav-link { color: coral; }' +
        ' .swatch { color: plum; } .tint { color: wheat; }';
      document.head.append(site);
    });

    test('should read, with the script running, only the site selectors our components use, and capture nothing', () => {
      runScript();

      expect(() => capturePage(document, { name: 'review', note: 'A review.', keep: ['.newsitem'] })).toThrow(
        'with the script running, only the CSS our components use is read'
      );
      // .toast is in our toast, though the site's jq-toast-wrap is on it too, and .swatch and .tint in js-ta-x- and
      // mce-ta-x- ones. Not .hidden-box p or .lone, in site elements we only hide, nor header .logo, .nav-link or .bar,
      // in ones we add a class to (landmarks, whatever their class, and a tagged progress bar), nor button, the
      // capture panel's
      expect(leaveSelectorsForOurs(document)).toBe(5);
      expect(selectorsLeftForOurs(document)).toEqual(['.button', '.menu-box span', '.toast', '.swatch', '.tint']);
    });

    // A section read, then swapped for its form and read again: both kept, as the capture can show only one
    test('should add, with the script running, what it reads to what an earlier read of the page left', () => {
      runScript();
      leaveSelectorsForOurs(document);
      find('.ta-x-extra-reviews').remove();
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div class="ta-x-ask-form"><span class="form-label">Link</span></div>'
      );
      site.textContent += ' .form-label { color: teal; }';

      expect(leaveSelectorsForOurs(document)).toBe(6);
      expect(selectorsLeftForOurs(document)).toEqual([
        '.button',
        '.menu-box span',
        '.toast',
        '.swatch',
        '.tint',
        '.form-label'
      ]);
    });

    // A games list row our highlight turned green: the site's rule for it is read from the row, though the row is the
    // site's, as the page has no green row with the script off. Not the rule for its other class, which it matches
    // anyway
    test('should read, with the script running, the site rules needing a site class we add, from its elements', () => {
      runScript();
      document.body.insertAdjacentHTML('beforeend', '<table><tr class="row green"><td>Game</td></tr></table>');
      site.textContent += ' tr.green td { color: olive; } tr.row td { color: gray; } .greenish { color: red; }';

      leaveSelectorsForOurs(document);

      expect(selectorsLeftForOurs(document)).toContain('tr.green td');
      expect(selectorsLeftForOurs(document)).not.toContain('tr.row td');
    });

    test('should keep, with the script off, the site rules those selectors are in, and say so', () => {
      runScript();
      leaveSelectorsForOurs(document);
      scriptOff();

      const { html } = capturePage(
        document,
        { name: 'review', note: 'A review.', keep: ['.newsitem'] },
        undefined,
        selectorsLeftForOurs(document)
      );

      expect(html).toContain(
        'body.ta .newsitem { color: red; }\n.button:hover { color: green; }\n.menu-box span { color: navy; }\n' +
          '.toast { color: lime; }\n.swatch { color: plum; }\n.tint { color: wheat; }\n'
      );
      expect(html).not.toMatch(/unused|pink|teal|olive|maroon|aqua|silver|coral|ta-x-extra-reviews/);
      expect(html).toContain(
        '  For a story: CSS kept for our components too, by the 5 site selectors they use, read in a tab with the' +
          ' script running.\n'
      );
      expect(html).toContain('5 selectors kept for our components.');
    });

    // Storybook fetches a story's pictures; features read some in a spec's (the walkthrough preview's)
    test('should swap game and achievement pictures for the placeholder in a story capture only, and say so', () => {
      find('.newsitem').insertAdjacentHTML('beforeend', '<img src="/gameimagesm/X_0.jpg" width="450">');
      const capture = (forOurs: string[]) =>
        capturePage(document, { name: 'review', note: 'A review.', keep: ['.newsitem'] }, undefined, forOurs).html;

      const story = capture(['.button']);
      const spec = capture([]);

      expect(story).toContain(`<img src="${gamerModule.placeholderPicture}" width="450">`);
      expect(story).toContain("  Game, achievement and article pictures replaced with the site's placeholder.\n");
      expect(spec).toContain('<img src="/gameimagesm/X_0.jpg" width="450">');
      expect(spec).not.toContain('article pictures');
    });

    test('should leave nothing for another page, or after an hour', () => {
      useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 7, 12) });
      runScript();
      leaveSelectorsForOurs(document);
      scriptOff();

      window.location.href = 'https://www.trueachievements.com/game/X/achievements';
      const otherPage = selectorsLeftForOurs(document);
      window.location.href = page;
      vi.setSystemTime(new Date(2026, 11, 7, 13, 0, 1));

      expect([otherPage, selectorsLeftForOurs(document)]).toEqual([[], []]);
    });

    describe('classes we add to site elements', () => {
      // Every addClasses, classList.add and classList.toggle call across src (not specs or stories), by file and call,
      // with the classes it puts on the site's own elements, ours taken from where they're defined so a rename shows
      // here. [] where the element is one of ours. A new call fails the first spec until it's listed here, a class of
      // ours it adds to a site element the second until it's in siteTags, and a site class the third until it's in
      // siteClassesWeAdd (capture.ts)
      const classAdders: Record<string, Record<string, string[]>> = {
        'features/all-pages/emojis/EmojiPicker/EmojiPicker.tsx': { 'addClasses(button, hideClass)': [hideClass] },
        'features/all-pages/sticky-header/fit-menus.ts': {
          'classList.add(styles.fitMenu)': [stickyHeader.fitMenu],
          'classList.add(styles.fitMenu, styles.fitMenuMeasuring)': [
            stickyHeader.fitMenu,
            stickyHeader.fitMenuMeasuring
          ],
          'classList.add(styles.fitMenuScrolls)': [stickyHeader.fitMenuScrolls]
        },
        'features/all-pages/sticky-header/StickyHeader/StickyHeader.tsx': {
          'classList.add(className)': Object.values(slideClasses),
          'addClasses(header, styles.stickyHeader)': [stickyHeader.stickyHeader]
        },
        'features/game/extra-reviews/OfficialReview/OfficialReview.tsx': {
          'addClasses(review.article, hideClass)': [hideClass]
        },
        'features/game/shared/add-achievement-leaderboard-link.tsx': {
          'addClasses(progress, styles.achievementLeaderboardLinks)': [gameShared.achievementLeaderboardLinks]
        },
        'features/game/shared/collapsible-groups.tsx': {
          'addClasses(body, styles.collapsibleGroups)': [gameShared.collapsibleGroups]
        },
        'features/game/walkthrough/hoverable-paragraphs/HoverableParagraphs/HoverableParagraphs.tsx': {
          'addClasses(page, styles.hoverableParagraphs)': [hoverable.hoverableParagraphs]
        },
        'features/gamer/achievements/GroupByGameButton/GroupByGameButton.tsx': {
          "classList.add(index % 2 === 0 ? 'even' : 'odd')": ['even', 'odd']
        },
        'features/games-list/HighlightGamesNotInCollectionButton/HighlightGamesNotInCollectionButton.tsx': {
          "classList.add('green')": ['green'],
          'classList.add(...striping)': ['even', 'odd']
        },
        'features/news/sales/hide-ad-rows/index.ts': { 'classList.add(styles.salesAdFree)': [salesAds.salesAdFree] },
        'features/news/sales/skip-off-screen-tables/index.ts': {
          'addClasses(parentElement, styles.skipOffScreen)': [skipTables.skipOffScreen]
        },
        'features/staff/walkthrough/edit-walkthrough-page/ImprovedImageSelector/ImprovedImageSelector.tsx': {
          'addClasses(imageContainer, styles.improvedImageSelector)': [editPage.improvedImageSelector]
        },
        'features/staff/walkthrough/edit-walkthrough-page/tinymce/append-color-picker.ts': {
          'classList.add(textColorClasses.noColor)': [editPage.textColorNoColor]
        },
        'features/staff/walkthrough/edit-walkthrough-page/tinymce/editor-theme.ts': {
          'classList.add(rootClass, staffStyles.staff)': [staff.staff]
        },
        'features/staff/walkthrough/edit-walkthrough-page/tinymce/source-code-button.tsx': {
          'classList.add(...buttonClasses)': [editPage.jsSourceCodeButton, editPage.sourceCodeButton]
        },
        'features/staff/walkthrough/edit-walkthrough-page/tinymce/StickyToolbar/StickyToolbar.tsx': {
          'addClasses(toolbar, styles.stickyTinymceToolbar)': [editPage.stickyTinymceToolbar]
        },
        'features/staff/walkthrough/edit-walkthrough-page/tinymce/toggle-theme-button.tsx': {
          'classList.add(...buttonClasses)': [editPage.jsThemeToggle, editPage.themeToggle]
        },
        'features/staff/walkthrough/index.ts': { 'classList.add(styles.staff)': [staff.staff] },
        'features/staff/walkthrough/manage-walkthrough/ManageWalkthrough/ManageWalkthrough.tsx': {
          "addClasses(item, 'button')": ['button'],
          'addClasses(buttonsRow, styles.manageWalkthroughActionButtonsRow)': [manage.manageWalkthroughActionButtonsRow]
        },
        'features/staff/walkthrough/walkthrough-page/StickyPageHistory/StickyPageHistory.tsx': {
          'addClasses(pageVersions, styles.walkthroughPageStickyPageHistory)': [
            walkthroughPage.walkthroughPageStickyPageHistory
          ]
        },
        'features/staff/walkthrough/walkthrough-page/WalkthroughPage/WalkthroughPage.tsx': {
          'addClasses(container, styles.walkthroughPageMoveButtonsToLeft)': [
            walkthroughPage.walkthroughPageMoveButtonsToLeft
          ],
          "addClasses(lockNotice, 'informationpanel')": ['informationpanel']
        },
        'features/staff/walkthrough/walkthrough-preview/hide-aside.ts': { "classList.add('no-aside')": ['no-aside'] },
        // addClasses itself: its callers are listed
        'page/add-classes.ts': { 'classList.add(...added)': [] },
        'page/sticky/stick-under-header.ts': {
          'classList.toggle(styles.stuck, stick)': [stickyUnder.stuck],
          'classList.toggle(styles.atEnd, atEnd)': [stickyUnder.atEnd],
          'addClasses(element, styles.stickyUnderHeader, ...(keepHeight ? [styles.keepHeight] : []))': [
            stickyUnder.stickyUnderHeader,
            stickyUnder.keepHeight
          ]
        },
        'page/sticky/sticky.ts': { 'classList.add(addAnimation)': Object.values(slideClasses) },
        'ui/stylesheet.ts': { 'classList.add(rootClass)': [] },
        // On our own tab bar
        'ui/tabs/TabBar/use-tab-bar-scroll.ts': { 'addClasses(container, styles.tabScroll)': [] }
      };

      // Each `file: call` in src that adds a class, its arguments read up to the bracket that closes them
      const scanned = (): string[] => {
        const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!**/*.spec.*', '!**/*.stories.*'], {
          query: '?raw',
          import: 'default',
          eager: true
        });

        return Object.entries(sources).flatMap(([path, source]) =>
          [...source.matchAll(/\b(addClasses|classList\.(?:add|toggle))\(/g)].map((match) => {
            let depth = 0;
            let end = match.index + match[0].length - 1;
            do {
              if (end >= source.length) {
                throw new Error(`${path}: ${match[0]} has no closing bracket`);
              }
              depth += { '(': 1, ')': -1 }[source[end]] ?? 0;
              end++;
            } while (depth > 0);

            return `${path.replace('/src/', '')}: ${source.slice(match.index, end)}`;
          })
        );
      };

      test('should list every call that adds a class', () => {
        const listed = Object.entries(classAdders).flatMap(([file, calls]) =>
          Object.keys(calls).map((call) => `${file}: ${call}`)
        );

        expect([...new Set(scanned())].sort()).toEqual(listed.sort());
      });

      test('should know every class of ours we add to site elements', () => {
        const added = Object.values(classAdders).flatMap((calls) => Object.values(calls).flat());

        expect([...siteTags].sort()).toEqual(
          [...new Set(added.filter((name) => /^(js-|mce-)?ta-x-/.test(name)))].sort()
        );
      });

      test("should know every site class we add to the site's elements", () => {
        const added = Object.values(classAdders).flatMap((calls) => Object.values(calls).flat());

        expect([...siteClassesWeAdd].sort()).toEqual(
          [...new Set(added.filter((name) => !/^(js-|mce-)?ta-x-/.test(name)))].sort()
        );
      });
    });

    test('should refuse to read with none of our components on the page', () => {
      document.documentElement.setAttribute(runningAttribute, 'trueachievements-extras.dev.user.js');

      expect(() => leaveSelectorsForOurs(document)).toThrow('none of our components are on the page yet');
      expect(localStorage.getItem(forOursKey)).toBeNull();
    });
  });

  test('should capture a page marked as having the script off', () => {
    document.documentElement.setAttribute(runningAttribute, scriptOffMark);

    const { html } = capturePage(document, { name: 'review', note: 'A review.', keep: ['.newsitem'] });

    expect(html).toContain('<p>Review</p>');
  });

  test('should keep the attributes asked for as the site wrote them, and say so in the header', () => {
    find('.newsitem p').setAttribute('onclick', 'Vote(1)');

    const { html } = capturePage(document, {
      name: 'review',
      note: 'A review.',
      keep: ['.newsitem'],
      keepAttributes: ['onclick']
    });

    expect(html).toContain('<p onclick="Vote(1)">Review</p>');
    expect(html).toContain('  Attributes kept as the site wrote them: onclick.\n');
  });

  test("should replace people's writing with lorem ipsum and say so", () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<ul class="posts"><li><article><div class="body">Use the controller method</div></article></li></ul>'
    );

    const { html } = capturePage(document, { name: 'thread', note: 'A thread.', keep: ['.newsitem', '.posts'] });

    expect(html).not.toContain('controller');
    expect(html).toContain("  People's writing replaced with lorem ipsum, each word the same length (1 passage).\n");
  });

  test('should count only the writing the fixture keeps, and say nothing when none is kept', () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<ul class="posts"><li><article><div class="body">Use the controller method</div></article></li></ul>'
    );

    const { html } = capturePage(document, { name: 'review', note: 'A review.', keep: ['.newsitem'] });

    expect(html).not.toContain("People's writing");
  });

  test('should name the one stand-in when only one other gamer is on the page', () => {
    find('.newsitem p').insertAdjacentHTML('beforeend', '<a href="/gamer/Someone">Someone</a>');

    const { html } = capturePage(document, { name: 'review', note: 'A review.', keep: ['.newsitem'] });

    expect(html).toContain('  Another gamer given a stand-in throughout (Gamer 1).\n');
    expect(html).not.toContain('Gamer 1 to Gamer 1');
  });

  test("should blank the signed-in reader's panel and say so", () => {
    signIn();
    document.body.insertAdjacentHTML('beforeend', '<div class="nav-gamer"><p>Feed</p></div>');

    const { html } = capturePage(document, { name: 'review', note: 'A review.', keep: ['.newsitem', '.nav-gamer'] });

    expect(html).toContain('<div class="nav-gamer"></div>');
    expect(html).toContain(
      "  The signed-in gamer's panel emptied, their scores set to 0, their badges and picture left out."
    );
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

  test("should ask again once when Cloudflare's check stops the read, and report it if it stops the next too", async () => {
    useFakeTimers();
    const challenge = (): Response =>
      new Response('Just a moment...', { status: 403, headers: { 'cf-mitigated': 'challenge' } });
    const pageFetch = stubPageFetch(async () =>
      pageFetch.mock.calls.length === 1 ? challenge() : new Response('<p>Y</p>')
    );

    const read = readServerPage(document, '/game/Y/reviews');
    await vi.advanceTimersByTimeAsync(challengeRetryMs);

    expect([pageFetch.mock.calls.length, (await read).source.body.innerHTML]).toEqual([2, '<p>Y</p>']);

    stubPageFetch(async () => challenge());
    const blocked = expect(readServerPage(document, '/game/Y/reviews')).rejects.toThrow(
      'https://www.trueachievements.com/game/Y/reviews answered 403'
    );
    await vi.advanceTimersByTimeAsync(challengeRetryMs);
    await blocked;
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
        keepAttributes: 'onclick, style',
        server: ' ?sbonly=1 '
      })
    ).toEqual({
      name: 'review',
      note: 'A review.',
      keep: ['.newsitem', 'aside .a, aside .b'],
      rows: [{ selector: 'ul.posts > li', indices: [0, 2] }],
      keepHidden: ['a', 'b', 'c'],
      keepQuery: [],
      keepAttributes: ['onclick', 'style'],
      server: '?sbonly=1'
    });
    expect(() =>
      parseFields({ name: 'r', note: 'n', keep: '', rows: 'ul.posts > li', keepHidden: '', keepQuery: '', server: '' })
    ).toThrow('rows take "<selector> = <i,j,…>"');
  });
});
