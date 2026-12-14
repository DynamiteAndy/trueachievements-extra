import { find, readFixtureDocument } from '@ta-x-test';

import { cleanCopiedHtml } from './copied-html';

// The guide sites' button and smiley pictures become TrueAchievements' own (guideSiteImages). The rest is
// read-guide-page.spec's, on whole guides
describe('game/shared/guide-sites/copied-html', () => {
  // A picture as a guide site serves it (PlaystationTrophies' d-pad left in Metal Gear Solid 2 HD's guide, Gamertag
  // Nation's Big Grin in Minecraft's, PSNProfiles' d-pad down in Tunic's), its file swapped for `file`
  const sites = [
    {
      site: 'PlaystationTrophies',
      fixture: '@ta-x-test-views/playstation-trophies-guide/metal-gear-solid-2.html',
      baseUrl: 'https://www.playstationtrophies.org/game/metal-gear-solid-2-hd/guide/',
      picture: 'img[src*="DpadLeft"]',
      file: 'DpadLeft.png'
    },
    {
      site: 'Gamertag Nation',
      fixture: '@ta-x-test-views/gamertag-nation-guides/minecraft.html',
      baseUrl: 'https://www.gamertagnation.com/',
      picture: 'img[src*="grin.gif"]',
      file: 'grin.gif'
    },
    {
      site: 'PSNProfiles',
      fixture: '@ta-x-test-views/psnprofiles-guide/tunic.html',
      baseUrl: 'https://psnprofiles.com/guide/24224-tunic-trophy-guide',
      picture: 'img[src$="d-down.svg"]',
      file: 'd-down.svg'
    }
  ];
  const psnProfiles = sites[2];
  const pictureAs = ({ fixture, picture, file }: (typeof sites)[number], newFile: string): string => {
    const image = find(picture, readFixtureDocument(fixture).body);
    image.setAttribute('src', (image.getAttribute('src') ?? '').replace(file, newFile));

    return image.outerHTML;
  };

  // The d-pad's five pictures, which PlaystationTrophies and Gamertag Nation name the same (shared by their maps;
  // PSNProfiles names its own, below)
  test.each(sites.slice(0, 2))("should use TrueAchievements' d-pad buttons for $site's", (site) => {
    const files = ['Dpad.png', 'DpadUp.png', 'DpadRight.png', 'DpadDown.png', 'DpadLeft.png'];

    const cleaned = cleanCopiedHtml(files.map((file) => pictureAs(site, file)).join(''), site.baseUrl);

    expect(
      [...new DOMParser().parseFromString(cleaned, 'text/html').querySelectorAll('img')].map((image) => [
        image.getAttribute('src'),
        image.getAttribute('width'),
        image.getAttribute('height')
      ])
    ).toEqual(
      ['cn_dpad', 'cn_up', 'cn_right', 'cn_down', 'cn_left'].map((code) => [
        `/images/controllerbuttons/Xbox%20One/${code}.png`,
        '18',
        '18'
      ])
    );
  });

  // PSNProfiles' buttons, as its guides serve them (/lib/img/icons/buttons/<file>, relative to the guide), become the Xbox
  // buttons in their place; the touch pad and its trophies, which TrueAchievements has none of, load from the site
  test("should use TrueAchievements' buttons for PSNProfiles' PlayStation ones, keeping its others from the site", () => {
    const buttons = {
      'cross.svg': 'cn_A',
      'circle.svg': 'cn_B',
      'square.svg': 'cn_X',
      'triangle.svg': 'cn_Y',
      'l1.svg': 'cn_LB',
      'r1.svg': 'cn_RB',
      'l2.svg': 'cn_LT',
      'r2.svg': 'cn_RT',
      'l3.svg': 'cn_LSc',
      'r3.svg': 'cn_RSc',
      'l-stick.svg': 'cn_LS',
      'l-stick-u.svg': 'cn_LSu',
      'l-stick-d.svg': 'cn_LSd',
      'l-stick-l.svg': 'cn_LSl',
      'l-stick-r.svg': 'cn_LSr',
      'r-stick.svg': 'cn_RS',
      'r-stick-u.svg': 'cn_RSu',
      'r-stick-d.svg': 'cn_RSd',
      'r-stick-l.svg': 'cn_RSl',
      'r-stick-r.svg': 'cn_RSr',
      'd-up.svg': 'cn_up',
      'd-down.svg': 'cn_down',
      'd-left.svg': 'cn_left',
      'd-right.svg': 'cn_right',
      'options.svg': 'cn_start'
    };
    const kept = ['tp.svg', 'gold.png'];

    const cleaned = cleanCopiedHtml(
      [...Object.keys(buttons), ...kept].map((file) => pictureAs(psnProfiles, file)).join(''),
      psnProfiles.baseUrl
    );

    expect(
      [...new DOMParser().parseFromString(cleaned, 'text/html').querySelectorAll('img')].map((image) =>
        image.getAttribute('src')
      )
    ).toEqual([
      ...Object.values(buttons).map((code) => `/images/controllerbuttons/Xbox%20One/${code}.png`),
      ...kept.map((file) => `https://psnprofiles.com/lib/img/icons/buttons/${file}`)
    ]);
  });

  // The Resero Network sites float a picture (or a picture with its caption) left or right with these classes, which
  // copied-body.scss lays out as the sites do: every other class goes, as before
  test('should keep only the picture-float classes', () => {
    const cleaned = cleanCopiedHtml(
      '<p class="u_text"><img class="image-style-align-right lazyload" src="https://img.playstationtrophies.org/a.jpg"></p>' +
        '<div class="image-style-align-left extra"><img src="https://img.playstationtrophies.org/b.jpg"><br>A caption</div>',
      'https://www.playstationtrophies.org/game/outlast/review/'
    );

    expect(
      [...new DOMParser().parseFromString(cleaned, 'text/html').body.querySelectorAll('*')].map(
        (element) => `${element.tagName.toLowerCase()}:${element.getAttribute('class')}`
      )
    ).toEqual(['p:null', 'img:image-style-align-right', 'div:image-style-align-left', 'img:null', 'br:null']);
  });

  // XboxAchievements' older reviews centre their score pictures with display: block and auto side margins, so that
  // centring is kept, but no other margin or display
  test('should keep a picture centred with auto side margins, and drop other margins and displays', () => {
    const cleaned = cleanCopiedHtml(
      '<img src="https://www.xboxachievements.com/a.jpg" style="display: block; margin-left: auto; margin-right: auto;">' +
        '<img src="https://www.xboxachievements.com/b.jpg" style="margin: 0 auto">' +
        '<img src="https://www.xboxachievements.com/c.jpg" style="display: none; margin-left: 40px; margin-right: auto">' +
        '<img src="https://www.xboxachievements.com/d.jpg" style="margin-left: auto">',
      'https://www.xboxachievements.com/game/gears-of-war-3/review/'
    );

    expect(
      [...new DOMParser().parseFromString(cleaned, 'text/html').body.querySelectorAll('img')].map((image) =>
        image.getAttribute('style')
      )
    ).toEqual([
      'display:block;margin-left:auto;margin-right:auto',
      'display:block;margin-left:auto;margin-right:auto',
      null,
      null
    ]);
  });

  // Only a picture is centred that way: display: block would change how a centred table or inline block is laid out
  test('should drop auto side margins from anything but a picture', () => {
    const cleaned = cleanCopiedHtml(
      '<table style="margin-left: auto; margin-right: auto"><tbody><tr><td>a</td></tr></tbody></table>' +
        '<div style="margin: 0 auto">b</div>',
      'https://www.xboxachievements.com/game/gears-of-war-3/review/'
    );

    expect(
      [...new DOMParser().parseFromString(cleaned, 'text/html').body.querySelectorAll('table, div')].map((element) =>
        element.getAttribute('style')
      )
    ).toEqual([null, null]);
  });

  // A guide can have dozens of pictures, some large: each loads as it nears the screen, whatever the copy said (a
  // guide's own eager loading is dropped with its other attributes first)
  test('should load every picture lazily, decoded off the main thread', () => {
    const cleaned = cleanCopiedHtml(
      '<img src="https://i.psnprofiles.com/guides/24224/81c842.jpg" loading="eager">' +
        '<img src="/images/controllerbuttons/Xbox%20One/cn_A.png" width="18" height="18">',
      'https://psnprofiles.com/guide/24224-tunic-trophy-guide'
    );

    expect(
      [...new DOMParser().parseFromString(cleaned, 'text/html').querySelectorAll('img')].map((image) => [
        image.getAttribute('loading'),
        image.getAttribute('decoding')
      ])
    ).toEqual([
      ['lazy', 'async'],
      ['lazy', 'async']
    ]);
  });

  test('should drop a form with a field named remove', () => {
    // As a browser reads a form's field of that name, before the method (happy-dom gives the method)
    Object.defineProperty(HTMLFormElement.prototype, 'remove', {
      configurable: true,
      get(this: HTMLFormElement) {
        return this.querySelector('[name="remove"]');
      }
    });
    onTestFinished(() => {
      Reflect.deleteProperty(HTMLFormElement.prototype, 'remove');
    });

    expect(
      cleanCopiedHtml(
        '<p>Press A.</p><form><input name="remove"></form>',
        'https://www.gamertagnation.com/game/minecraft/guides/'
      )
    ).toBe('<p>Press A.</p>');
  });

  // Copied text is shown on TrueAchievements, where a relative address would be requested from TrueAchievements, with
  // the gamer's cookies: only addresses on the guide site or the web stay
  test.each([
    {
      name: "a smiley path climbing out with .. (made absolute to the guide site, as it's no TrueAchievements picture)",
      html: '<img src="/images/smiley/../../gamer/x/logout">',
      kept: ['img src=https://www.xboxachievements.com/gamer/x/logout']
    },
    {
      name: 'a video, audio or image map address (removed: only links and pictures keep one)',
      html: '<video src="/some/page"></video><audio><source src="/other/page"></audio><map><area href="/area/page"></map>',
      kept: []
    },
    {
      name: 'a TrueAchievements page written in full (its address removed)',
      html: '<img src="https://www.trueachievements.com/gamer/x/logout">',
      kept: []
    },
    {
      name: 'a TrueAchievements page from // (its address removed)',
      html: '<img src="//www.trueachievements.com/gamer/x/logout">',
      kept: []
    },
    {
      name: 'a TrueAchievements page on its host written with a trailing dot (its address removed)',
      html: '<img src="https://www.trueachievements.com./gamer/x/logout">',
      kept: []
    },
    {
      name: 'a smiley path written in full climbing out with .. (its address removed)',
      html: '<img src="https://www.trueachievements.com/images/smiley/../../gamer/x/logout">',
      kept: []
    },
    {
      name: "TrueAchievements' own smiley written in full (kept)",
      html: '<img src="//www.trueachievements.com/images/smiley/smile.gif">',
      kept: ['img src=https://www.trueachievements.com/images/smiley/smile.gif']
    },
    {
      name: "the site's image proxy (kept)",
      html: '<img src="https://ip.trueachievements.com/remote/img.youtube.com%2Fvi%2Fx%2Fhqdefault.jpg">',
      kept: ['img src=https://ip.trueachievements.com/remote/img.youtube.com%2Fvi%2Fx%2Fhqdefault.jpg']
    },
    {
      name: "TrueAchievements' own smiley (kept as it is)",
      html: '<img src="/images/smiley/smile.gif">',
      kept: ['img src=/images/smiley/smile.gif']
    }
  ])('should leave no TrueAchievements address but its own pictures: $name', ({ html, kept }) => {
    const baseUrl = 'https://www.xboxachievements.com/game/x/review/';
    const cleaned = new DOMParser().parseFromString(cleanCopiedHtml(html, baseUrl), 'text/html').body;

    expect(
      [...cleaned.querySelectorAll('[src], [href]')].map((element) =>
        ['src', 'href']
          .filter((name) => element.hasAttribute(name))
          .map((name) => `${element.tagName.toLowerCase()} ${name}=${element.getAttribute(name)}`)
          .join()
      )
    ).toEqual(kept);
  });

  // A video as its id, its playlist's and where it starts, as far as it has them
  const describeVideo = (placeholder: Element): string =>
    ['id', 'list', 'start']
      .map((name) => placeholder.getAttribute(`data-youtube-${name}`))
      .filter(Boolean)
      .join();

  // The embedded video in GTA 6's review on XboxAchievements (a lazy-loaded youtube-nocookie.com player, its address in
  // data-src), with its address moved or changed: the forms a page could serve it in
  test.each([
    {
      name: 'its address in src instead of data-src',
      change: (frame: Element) => {
        frame.setAttribute('src', frame.getAttribute('data-src') ?? '');
        frame.removeAttribute('data-src');
      },
      video: 'cW4gGu7Xdu0'
    },
    {
      // As Destiny's review, from 2014, has it
      name: "an older review's player, its address in src with no scheme",
      change: (frame: Element) => {
        frame.setAttribute('src', '//www.youtube.com/embed/MTsOxnsq-RQ');
        frame.removeAttribute('data-src');
      },
      video: 'MTsOxnsq-RQ'
    },
    {
      name: 'on youtube.com instead of youtube-nocookie.com',
      change: (frame: Element) => frame.setAttribute('data-src', 'https://www.youtube.com/embed/cW4gGu7Xdu0'),
      video: 'cW4gGu7Xdu0'
    },
    {
      // As YouTube's own embed code for a playlist has it: `videoseries` where a video's id would be, and as long as one.
      // A playlist's id can have a - and a _ in it, as this one does
      name: "a playlist, with the playlist's own id",
      change: (frame: Element) =>
        frame.setAttribute('data-src', 'https://www.youtube.com/embed/videoseries?si=x&list=PLY-q0_3t9lSw&start=95'),
      video: 'videoseries,PLY-q0_3t9lSw,95'
    },
    {
      name: 'a playlist missing its id (removed, as it plays nothing)',
      change: (frame: Element) => frame.setAttribute('data-src', 'https://www.youtube.com/embed/videoseries?rel=0'),
      video: null
    },
    {
      // With nothing where a video's id would be: YouTube plays it as it does the first
      name: "a playlist in YouTube's other address for one",
      change: (frame: Element) =>
        frame.setAttribute('data-src', 'https://www.youtube.com/embed?listType=playlist&list=PLY-q0_3t9lSw&start=95'),
      video: 'videoseries,PLY-q0_3t9lSw,95'
    },
    {
      name: 'a playlist in that address with a slash after embed, and its listType last',
      change: (frame: Element) =>
        frame.setAttribute('data-src', '//www.youtube-nocookie.com/embed/?list=PLY-q0_3t9lSw&listType=playlist'),
      video: 'videoseries,PLY-q0_3t9lSw'
    },
    {
      name: 'a playlist in that address with no listType',
      change: (frame: Element) => frame.setAttribute('data-src', 'https://www.youtube.com/embed?list=PLY-q0_3t9lSw'),
      video: 'videoseries,PLY-q0_3t9lSw'
    },
    {
      name: 'that address with no playlist in it (removed, as it plays nothing)',
      change: (frame: Element) => frame.setAttribute('data-src', 'https://www.youtube.com/embed?listType=playlist'),
      video: null
    },
    {
      // Its list is the channel's name, which plays nothing as a playlist's id
      name: "a channel's latest videos (removed, as they're no guide's own)",
      change: (frame: Element) =>
        frame.setAttribute('data-src', 'https://www.youtube.com/embed?listType=user_uploads&list=GoogleDevelopers'),
      video: null
    },
    {
      name: "a channel's latest videos in a playlist's first address (removed too)",
      change: (frame: Element) =>
        frame.setAttribute(
          'data-src',
          'https://www.youtube.com/embed/videoseries?list=GoogleDevelopers&listType=user_uploads'
        ),
      video: null
    },
    {
      name: "another site's player in such an address (removed, as every embedded page is)",
      change: (frame: Element) =>
        frame.setAttribute('data-src', 'https://player.vimeo.com/embed?listType=playlist&list=PLY-q0_3t9lSw'),
      video: null
    },
    {
      name: 'one video of a playlist, on its own',
      change: (frame: Element) =>
        frame.setAttribute('data-src', 'https://www.youtube.com/embed/cW4gGu7Xdu0?list=PLC77007E23FF423C6'),
      video: 'cW4gGu7Xdu0'
    },
    {
      name: "a channel's live stream (removed, as it plays only while the channel is live)",
      change: (frame: Element) =>
        frame.setAttribute('data-src', 'https://www.youtube.com/embed/live_stream?channel=UCl_2RvP-0okQ-Sfiugk'),
      video: null
    },
    {
      name: "another site's player (removed, as every embedded page is)",
      change: (frame: Element) => frame.setAttribute('data-src', 'https://player.vimeo.com/video/76979871'),
      video: null
    }
  ])("should make a review's embedded video the site's own lazy video: $name", ({ change, video }) => {
    const frame = find('iframe', readFixtureDocument('@ta-x-test-views/xbox-achievements-review/gta-6.html').body);
    change(frame);

    const cleaned = new DOMParser().parseFromString(
      cleanCopiedHtml(`<p>${frame.outerHTML}</p>`, 'https://www.xboxachievements.com/game/grand-theft-auto-6/review/'),
      'text/html'
    ).body;

    expect([cleaned.querySelector('iframe'), [...cleaned.querySelectorAll('div.lazyYT')].map(describeVideo)]).toEqual([
      null,
      video ? [video] : []
    ]);
  });

  // Gamertag Nation's Grand Theft Auto VI guide to Capital Offense, nothing but a link to its video: as the site writes
  // it (its address, shortened), then as other posts could
  const videoLink = (text?: string, href?: string): Element => {
    const link = find(
      '#guide-7054 a[href*="youtube.com/watch"]',
      readFixtureDocument('@ta-x-test-views/gamertag-nation-guides/grand-theft-auto-vi.html').body
    );
    if (text !== undefined) {
      link.textContent = text;
      link.setAttribute('href', href ?? text);
    }
    return link;
  };
  // Each video, and each link as where it leads
  const videosAndLinks = (html: string): string[] =>
    [
      ...new DOMParser()
        .parseFromString(cleanCopiedHtml(html, 'https://www.gamertagnation.com/'), 'text/html')
        .querySelectorAll('a, .lazyYT')
    ].map((element) => (element.tagName === 'A' ? `link to ${element.getAttribute('href')}` : describeVideo(element)));

  test.each<{ name: string; text?: string; href?: string; video: string }>([
    { name: 'its address shortened by the site', video: '0okQ-Sfiugk' },
    { name: 'a shared link', text: 'https://youtu.be/0okQ-Sfiugk?si=x', video: '0okQ-Sfiugk' },
    {
      name: 'a shared link typed with no scheme',
      text: 'youtu.be/0okQ-Sfiugk',
      href: 'http://youtu.be/0okQ-Sfiugk',
      video: '0okQ-Sfiugk'
    },
    { name: "the phone site's", text: 'https://m.youtube.com/watch?v=0okQ-Sfiugk', video: '0okQ-Sfiugk' },
    { name: 'a Short', text: 'https://www.youtube.com/shorts/0okQ-Sfiugk', video: '0okQ-Sfiugk' },
    { name: 'a stream', text: 'https://www.youtube.com/live/0okQ-Sfiugk?feature=share', video: '0okQ-Sfiugk' },
    { name: 'starting so many seconds in', text: 'https://youtu.be/0okQ-Sfiugk?t=95', video: '0okQ-Sfiugk,95' },
    {
      name: 'starting so many hours, minutes and seconds in, its options in another order',
      text: 'https://www.youtube.com/watch?app=desktop&t=1h2m3s&v=0okQ-Sfiugk',
      video: '0okQ-Sfiugk,3723'
    }
  ])("should make a link that's only a YouTube address the site's own lazy video: $name", ({ text, href, video }) => {
    expect(videosAndLinks(`<p>${videoLink(text, href).outerHTML}</p>`)).toEqual([video]);
  });

  test.each([
    {
      // As PSNProfiles' LEGO Pirates guide lists its walkthrough videos
      name: 'with words of its own',
      text: 'Ch. 1 - Port Royal',
      href: 'https://www.youtube.com/watch?v=0okQ-Sfiugk'
    },
    {
      name: 'with words before its address',
      text: 'Watch from 2:00: https://youtu.be/0okQ-Sfiugk',
      href: 'https://youtu.be/0okQ-Sfiugk'
    },
    {
      name: 'with words after its address',
      text: 'https://youtu.be/0okQ-Sfiugk from 2:00',
      href: 'https://youtu.be/0okQ-Sfiugk'
    },
    { name: "a member's channel", text: 'https://www.youtube.com/channel/UCl_2RvP-0okQ-Sfiugk' },
    { name: 'its video id cut short', text: 'https://www.youtube.com/watch?v=UF1ojfsfQ' },
    { name: 'its video id too long', text: 'https://www.youtube.com/watch?v=0okQ-Sfiugk0' },
    { name: 'leading somewhere else', text: 'https://youtu.be/0okQ-Sfiugk', href: 'https://example.com/0okQ-Sfiugk' }
  ])('should leave a YouTube link that plays nothing itself, or says more, a link: $name', ({ text, href }) => {
    expect(videosAndLinks(`<p>${videoLink(text, href).outerHTML}</p>`)).toEqual([`link to ${href ?? text}`]);
  });

  // A player is as wide as what it's in, and a table's cell is as wide as its text: a video in one would be 0 wide
  test('should leave a YouTube address in a table a link', () => {
    expect(videosAndLinks(`<table><tbody><tr><td>${videoLink().outerHTML}</td></tr></tbody></table>`)).toEqual([
      'link to https://www.youtube.com/watch?v=0okQ-Sfiugk&list=PLY-q0_3t9lSw&index=2'
    ]);
  });

  // A player takes a line to itself, so one in a sentence would split it in two. Two addresses, each where the text
  // around them has its number
  const showVideosIn = (text: string): string[] =>
    videosAndLinks(
      text
        .replace('{1}', videoLink('https://youtu.be/0okQ-Sfiugk').outerHTML)
        .replace('{2}', videoLink('https://youtu.be/MTsOxnsq-RQ').outerHTML)
    );

  test.each([
    { name: 'words after it', text: '<p>See {1} for how.</p>' },
    { name: 'its closing bracket after it', text: '<p>See the video ({1})</p>' },
    { name: "words after the bold text it's in", text: '<p>See <b>{1}</b> for how.</p>' },
    { name: 'words in bold after it', text: '<p>See {1} <b>for how.</b></p>' },
    { name: "words after it, with no paragraph they're in", text: 'See {1} for how.' }
  ])('should leave a YouTube address in a sentence a link: $name', ({ text }) => {
    expect(showVideosIn(text)).toEqual(['link to https://youtu.be/0okQ-Sfiugk']);
  });

  test('should leave every YouTube address in a sentence a link, one at its end too', () => {
    expect(showVideosIn('<p>Part one is {1} and part two is {2}</p>')).toEqual([
      'link to https://youtu.be/0okQ-Sfiugk',
      'link to https://youtu.be/MTsOxnsq-RQ'
    ]);
  });

  test.each([
    { name: 'words before it', text: '<p>My video guide: {1}</p>' },
    { name: 'a line to itself between two others', text: '<p>See<br>{1}<br>for how.</p>' },
    { name: 'a paragraph after it', text: '{1}<p>See above for how.</p>' },
    { name: "words after the paragraph it's in", text: '<p>{1}</p>See above for how.' },
    { name: 'another item after its own in a list', text: '<ul><li>{1}</li><li>See above for how.</li></ul>' },
    { name: 'a button after it, which is removed', text: '<p>{1} <button>Copy</button></p>' }
  ])("should make a YouTube address that ends its line the site's own lazy video: $name", ({ text }) => {
    expect(showVideosIn(text)).toEqual(['0okQ-Sfiugk']);
  });

  test('should make videos of YouTube addresses that follow one another on a line', () => {
    expect(showVideosIn('<p>Both parts: {1} {2}</p>')).toEqual(['0okQ-Sfiugk', 'MTsOxnsq-RQ']);
  });

  test("should start an embedded video where its page's player does", () => {
    expect(
      videosAndLinks('<iframe src="https://www.youtube.com/embed/0okQ-Sfiugk?rel=0&amp;start=95"></iframe>')
    ).toEqual(['0okQ-Sfiugk,95']);
  });

  // A guide is cleaned as it's read and again as it's shown, so what the first leaves has to come through the second
  test.each([
    { name: 'where it starts', video: 'data-youtube-id="0okQ-Sfiugk" data-youtube-start="95"' },
    { name: "a playlist's id", video: 'data-youtube-id="videoseries" data-youtube-list="PLY-q0_3t9lSw"' },
    {
      name: "but not a start that's no number",
      video: 'data-youtube-id="0okQ-Sfiugk" data-youtube-start="95&amp;mute=1"',
      kept: 'data-youtube-id="0okQ-Sfiugk"'
    },
    {
      name: "nor a playlist's id with more after it",
      video: 'data-youtube-id="0okQ-Sfiugk" data-youtube-list="PLC77007E23FF423C6&amp;mute=1"',
      kept: 'data-youtube-id="0okQ-Sfiugk"'
    }
  ])("should clean a stored guide's video down to what plays it: $name", ({ video, kept = video }) => {
    expect(
      cleanCopiedHtml(`<div class="lazyYT x" ${video} data-x="1" title="x">x</div>`, 'https://www.gamertagnation.com/')
    ).toBe(`<div class="lazyYT" ${kept}></div>`);
  });

  // As one read before these were left out has them
  test.each([
    { name: 'a playlist missing its id', video: 'data-youtube-id="videoseries"' },
    {
      name: 'a playlist whose id has more after it',
      video: 'data-youtube-id="videoseries" data-youtube-list="PLC77007E23FF423C6&amp;mute=1"'
    },
    { name: "a channel's live stream", video: 'data-youtube-id="live_stream"' }
  ])("should leave out a stored guide's player with nothing to play: $name", ({ video }) => {
    expect(
      cleanCopiedHtml(`<p>Video guide:</p><div class="lazyYT" ${video}></div>`, 'https://www.gamertagnation.com/')
    ).toBe('<p>Video guide:</p><div></div>');
  });
});
