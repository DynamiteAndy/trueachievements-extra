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

    expect([
      cleaned.querySelector('iframe'),
      [...cleaned.querySelectorAll('div.lazyYT')].map((placeholder) => placeholder.getAttribute('data-youtube-id'))
    ]).toEqual([null, video ? [video] : []]);
  });
});
