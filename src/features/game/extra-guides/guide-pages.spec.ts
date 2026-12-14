import { readFixtureDocument } from '@ta-x-test';

import { hasContent } from './guide-matching';
import { getGamertagNationGuides, getPsnProfilesGuides, getReseroGuides } from './guide-pages';

describe('game/extra-guides/guide-pages', () => {
  describe('getReseroGuides', () => {
    test.each([
      {
        site: 'XboxAchievements',
        fixture: '@ta-x-test-views/xbox-achievements-guide/gears-of-war.html',
        url: 'https://www.xboxachievements.com/game/gears-of-war/guide/',
        // Prison Breakout has 17 comments; Completed Act 3 on Hardcore, none yet (its icon, with no count)
        expected: [
          { title: 'Prison Breakout', author: 'marx0r', comments: 17, gamerscore: 10 },
          { title: 'Completed Act 3 on Hardcore', author: 'marx0r', comments: 0, gamerscore: 20 }
        ]
      },
      {
        site: 'PlaystationTrophies',
        fixture: '@ta-x-test-views/playstation-trophies-guide/g-force-author.html',
        url: 'https://www.playstationtrophies.org/game/g-force/guide/',
        // A trophy has a type, not a gamerscore
        expected: [
          { title: '100% Complete!', author: 'Lil_Mermaid_Girl', comments: 0 },
          { title: 'Distinguished Service Medal', author: 'Lil_Mermaid_Girl', comments: 1 }
        ]
      }
    ])(
      "should read $site's guides with the page's author, and each one's own comment count and gamerscore",
      ({ fixture, url, expected }) => {
        expect(
          getReseroGuides(readFixtureDocument(fixture), url).map(({ title, author, comments, gamerscore }) => ({
            title,
            author,
            comments,
            gamerscore
          }))
        ).toEqual(expected);
      }
    );

    // What tells apart achievements sharing a title (a game's and its DLC's)
    test("should read each achievement's description", () => {
      const guides = getReseroGuides(
        readFixtureDocument('@ta-x-test-views/xbox-achievements-guide/g-force.html'),
        'https://www.xboxachievements.com/game/g-force/guide/'
      );

      expect(guides.find(({ title }) => title === '"Countdown"')?.description).toBe('Finish mission');
    });

    test('should read no author or comment count from a page that shows neither, as a guide read before had none', () => {
      // The page has no Author section; its comment icons taken out
      const page = readFixtureDocument('@ta-x-test-views/playstation-trophies-guide/metal-gear-solid-3.html');
      page.querySelectorAll('.achilist__icons .icon-comments').forEach((icon) => icon.remove());
      const [guide] = getReseroGuides(
        page,
        'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/guide/'
      );

      expect(Object.keys(guide)).toEqual(['title', 'description', 'href', 'guide']);
    });
  });

  describe('getGamertagNationGuides', () => {
    test('should leave out an edited guide\'s "Updated" note and the line under it, starting at the guide', () => {
      const [edited] = getGamertagNationGuides(
        readFixtureDocument('@ta-x-test-views/gamertag-nation-guides/gears-of-war.html'),
        'https://www.gamertagnation.com/game/gears-of-war/guides'
      );

      expect(edited.guide.trim()).toMatch(/^AMET UT AD PARIATUR EST AMET CONSECTETUR:/);
      expect(edited.guide).not.toMatch(/Updated|01-27-2017|<hr/);
    });

    test("should read each guide's member, linking to their profile, and its helpful and not helpful votes", () => {
      expect(
        getGamertagNationGuides(
          readFixtureDocument('@ta-x-test-views/gamertag-nation-guides/gears-of-war.html'),
          'https://www.gamertagnation.com/game/gears-of-war/guides'
        ).map(({ title, author, authorHref, votes, comments }) => ({ title, author, authorHref, votes, comments }))
      ).toEqual([
        {
          title: 'Inconceivable!',
          author: 'B8TINGU',
          authorHref: 'https://www.gamertagnation.com/member/b8tingu',
          votes: { up: 9, down: 0 },
          comments: undefined
        },
        {
          title: 'All That Juice',
          author: 'thanatos8285',
          authorHref: 'https://www.gamertagnation.com/member/thanatos8285',
          votes: { up: 2, down: 0 },
          comments: undefined
        }
      ]);
    });
  });

  describe('getGamertagNationGuides, guides that are only a video', () => {
    // Grand Theft Auto VI's: one is a link to its video; In The Beginning's is a player whose video id is cut short, which
    // plays nothing on the site either
    test('should read the video a guide links to, and nothing from one whose video is broken', () => {
      const guides = getGamertagNationGuides(
        readFixtureDocument('@ta-x-test-views/gamertag-nation-guides/grand-theft-auto-vi.html'),
        'https://www.gamertagnation.com/game/grand-theft-auto-vi/guides/'
      );

      expect(
        guides.map((guide) => ({
          title: guide.title,
          author: guide.author,
          shown: hasContent(guide),
          videos: [...guide.guide.matchAll(/data-youtube-id="([^"]*)"/g)].map(([, id]) => id)
        }))
      ).toEqual([
        { title: 'Capital Offense', author: 'SaxenGamer', shown: true, videos: ['0okQ-Sfiugk'] },
        { title: 'In The Beginning…', author: 'SaxenGamer', shown: false, videos: [] },
        { title: 'Capital Offense', author: 'zoid', shown: true, videos: [] }
      ]);
    });
  });

  describe('getPsnProfilesGuides', () => {
    const tunic = 'https://psnprofiles.com/guide/24224-tunic-trophy-guide';
    const guides = () =>
      getPsnProfilesGuides(readFixtureDocument('@ta-x-test-views/psnprofiles-guide/tunic.html'), tunic);

    // The overview and roadmap are no trophy's, and The End (the platinum) has no text of its own
    test("should read each trophy's guide, with the guide's author linking to their profile, and nothing else", () => {
      expect(
        guides().map(({ title, href, author, authorHref, coAuthors }) => ({
          title,
          href,
          author,
          authorHref,
          coAuthors
        }))
      ).toEqual([
        {
          title: 'A Stick!',
          href: 'https://psnprofiles.com/trophy/18334-tunic/2-a-stick',
          author: 'Tio__Zer0',
          authorHref: 'https://psnprofiles.com/Tio__Zer0'
        },
        {
          title: 'Bring it to the wrong fight',
          href: 'https://psnprofiles.com/trophy/18334-tunic/35-bring-it-to-the-wrong-fight',
          author: 'Tio__Zer0',
          authorHref: 'https://psnprofiles.com/Tio__Zer0'
        }
      ]);
    });

    // Its byline: "By Roronora_Zoro666, Lil-Gameboy123, ryannumber3gamer and ShrubbaTub"
    test('should read every author of a guide by several, each linking to their profile', () => {
      const [dynamite] = getPsnProfilesGuides(
        readFixtureDocument('@ta-x-test-views/psnprofiles-guide/rayman-legends-retold.html'),
        'https://psnprofiles.com/guide/26497-rayman-legends-retold-trophy-guide'
      );

      expect([dynamite.author, dynamite.authorHref, dynamite.coAuthors]).toEqual([
        'Roronora_Zoro666',
        'https://psnprofiles.com/Roronora_Zoro666',
        [
          { name: 'Lil-Gameboy123', href: 'https://psnprofiles.com/Lil-Gameboy123' },
          { name: 'ryannumber3gamer', href: 'https://psnprofiles.com/ryannumber3gamer' },
          { name: 'ShrubbaTub', href: 'https://psnprofiles.com/ShrubbaTub' }
        ]
      ]);
    });

    test("should copy a trophy's text alone, its pictures and video kept and its d-pad buttons TrueAchievements' own", () => {
      const [stick, wrongFight] = guides().map(({ guide }) => new DOMParser().parseFromString(guide, 'text/html'));

      expect([...stick.querySelectorAll('img')].map((image) => image.getAttribute('src'))).toEqual([
        'https://i.psnprofiles.com/guides/24224/81c842.jpg',
        'https://i.psnprofiles.com/guides/24224/523822.jpg'
      ]);
      expect(stick.body.textContent).not.toMatch(/Story|89\.44%/);
      expect([...wrongFight.querySelectorAll('img')].map((image) => image.getAttribute('src'))).toEqual([
        '/images/controllerbuttons/Xbox%20One/cn_down.png',
        '/images/controllerbuttons/Xbox%20One/cn_right.png',
        '/images/controllerbuttons/Xbox%20One/cn_up.png',
        '/images/controllerbuttons/Xbox%20One/cn_left.png'
      ]);
      expect(wrongFight.querySelector('div.lazyYT')?.getAttribute('data-youtube-id')).toBe('ruUqK9v94HQ');
    });

    // The trophy's description follows its name, in the same cell
    test("should read each trophy's description", () => {
      const guides = getPsnProfilesGuides(readFixtureDocument('@ta-x-test-views/psnprofiles-guide/tunic.html'), tunic);

      expect(guides.map(({ title, description }) => [title, description])).toEqual([
        ['A Stick!', 'Found a stick'],
        ['Bring it to the wrong fight', 'Found a certain weapon before getting a sword. (Page 38)']
      ]);
    });

    test('should read no author from a guide without its byline', () => {
      const guideDocument = readFixtureDocument('@ta-x-test-views/psnprofiles-guide/tunic.html');
      guideDocument.querySelector('.guide-info')?.remove();

      expect(getPsnProfilesGuides(guideDocument, tunic).map((guide) => Object.keys(guide))).toEqual([
        ['title', 'description', 'href', 'guide'],
        ['title', 'description', 'href', 'guide']
      ]);
    });
  });
});
