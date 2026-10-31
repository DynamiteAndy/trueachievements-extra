import { readFixtureDocument } from '@ta-x-test';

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
          { title: 'Prison Breakout', author: 'marx0r', comments: 17 },
          { title: 'Completed Act 3 on Hardcore', author: 'marx0r', comments: 0 }
        ]
      },
      {
        site: 'PlaystationTrophies',
        fixture: '@ta-x-test-views/playstation-trophies-guide/g-force-author.html',
        url: 'https://www.playstationtrophies.org/game/g-force/guide/',
        expected: [
          { title: '100% Complete!', author: 'Lil_Mermaid_Girl', comments: 0 },
          { title: 'Distinguished Service Medal', author: 'Lil_Mermaid_Girl', comments: 1 }
        ]
      }
    ])(
      "should read $site's guides with the page's author and each one's comment count",
      ({ fixture, url, expected }) => {
        expect(
          getReseroGuides(readFixtureDocument(fixture), url).map(({ title, author, comments }) => ({
            title,
            author,
            comments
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
      const [guide] = getReseroGuides(
        readFixtureDocument('@ta-x-test-views/playstation-trophies-guide/metal-gear-solid-3.html'),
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

      expect(edited.guide.trim()).toMatch(/^THIS IS MY SOLUTION FOR THIS ACHIEVEMENT:/);
      expect(edited.guide).not.toMatch(/Updated|<hr/);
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

  describe('getPsnProfilesGuides', () => {
    const tunic = 'https://psnprofiles.com/guide/24224-tunic-trophy-guide';
    const guides = () =>
      getPsnProfilesGuides(readFixtureDocument('@ta-x-test-views/psnprofiles-guide/tunic.html'), tunic);

    // The overview and roadmap are no trophy's, and The End (the platinum) has no text of its own
    test("should read each trophy's guide, with the guide's author linking to their profile, and nothing else", () => {
      expect(guides().map(({ title, href, author, authorHref }) => ({ title, href, author, authorHref }))).toEqual([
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
