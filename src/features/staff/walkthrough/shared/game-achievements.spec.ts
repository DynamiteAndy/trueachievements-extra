import { memoizedFetches } from '@ta-x-fetch';
import {
  emptyPage,
  readFixture,
  readFixtureDocument,
  required,
  setHtml,
  stubPageFetch,
  useFakeTimers
} from '@ta-x-test';

import { type GameAchievement, getGamePage, readGameAchievements, updateAchievementsCopy } from './game-achievements';

describe('staff/walkthrough/shared/game-achievements', () => {
  const hubUrl = 'https://www.trueachievements.com/game/BLUD';
  const pageUrl = `${hubUrl}/achievements`;
  const achievementsPage = readFixture('@ta-x-test-views/game-achievements/blud.html');
  const sprite = 'https://www.trueachievements.com/smaps/29337_G12914_1_1.jpg';

  const answerWith = (page: string) => stubPageFetch<typeof fetch>(async () => new Response(page));
  const achievementsOf = async (gameUrl: string): Promise<GameAchievement[]> =>
    (await getGamePage(gameUrl)).achievements;

  test("should read the game's achievements from its achievements page, not the game hub", async () => {
    const pageFetch = answerWith(achievementsPage);

    await getGamePage(`${hubUrl}/`);

    expect(pageFetch.mock.calls.map(([url]) => url)).toEqual([pageUrl]);
  });

  // Its address without the id of the gamer signed in, which the site ends each link with (#0 in the saved page)
  test('should list each achievement with its title, description, id, address and sprite icon', async () => {
    answerWith(achievementsPage);

    expect(await achievementsOf(hubUrl)).toEqual([
      {
        title: 'No Filter',
        description: 'Take Selifes with everyone you can.',
        id: '434650',
        href: 'https://www.trueachievements.com/a434650/no-filter-achievement',
        icon: { sprite, index: 3 }
      },
      {
        title: 'Token Collector',
        description: 'Find the first token in the game',
        id: '434651',
        href: 'https://www.trueachievements.com/a434651/token-collector-achievement',
        icon: { sprite, index: 4 }
      },
      {
        title: 'Duck Face',
        description: "Like you *wouldn't* take selfies with all of the animals.",
        id: '434666',
        href: 'https://www.trueachievements.com/a434666/duck-face-achievement',
        icon: { sprite, index: 19 }
      },
      {
        title: 'Gamer Grrrrrl',
        description: 'Beat Fantasy Adventure II.',
        id: '434685',
        href: 'https://www.trueachievements.com/a434685/gamer-grrrrrl-achievement',
        icon: { sprite, index: 38 }
      }
    ]);
  });

  test("should give the game's platforms too, from the page and from its copy", async () => {
    const pageFetch = answerWith(readFixture('@ta-x-test-views/game-achievements/asdivine-dios-for-walkthrough.html'));
    const platforms = ['Xbox One', 'Xbox Series X|S', 'Windows'];

    expect((await getGamePage(hubUrl)).platforms).toEqual(platforms);
    expect((await getGamePage(hubUrl)).platforms).toEqual(platforms);
    expect(pageFetch).toHaveBeenCalledOnce();
  });

  test('should leave out a row with no title link, and still read the others', async () => {
    // The first achievement's row without its title link
    const page = readFixtureDocument('@ta-x-test-views/game-achievements/blud.html');
    required(page.querySelector('main ul.ach-panels li a.title')).remove();
    answerWith(page.documentElement.outerHTML);

    const achievements = await achievementsOf(hubUrl);

    expect(achievements).toHaveLength(3);
    expect(achievements.map(({ title }) => title)).not.toContain('No Filter');
  });

  test("should leave out the icon when the page's sprite sheets can't be found", async () => {
    answerWith(achievementsPage.replace(/<style>\s*\.sms[\s\S]*?<\/style>/, ''));

    const achievements = await achievementsOf(hubUrl);

    expect(achievements.map(({ icon }) => icon)).toEqual([undefined, undefined, undefined, undefined]);
  });

  // Signed in, the site leaves a game's DLC out of its page when that's the choice saved to the account. The page's last
  // two rows stand in for a DLC's
  describe('with the DLC left out signed in', () => {
    const listed = async (): Promise<string[]> => (await achievementsOf(hubUrl)).map(({ title }) => title);
    const everyTitle = ['No Filter', 'Token Collector', 'Duck Face', 'Gamer Grrrrrl'];
    const withoutDlc = (): string => {
      const page = readFixtureDocument('@ta-x-test-views/game-achievements/blud.html');
      [...page.querySelectorAll('main ul.ach-panels li')].slice(2).forEach((row) => row.remove());
      return page.documentElement.outerHTML;
    };
    const answer = (signedOut: () => Response) =>
      stubPageFetch(async (_, options) => (options?.credentials === 'omit' ? signedOut() : new Response(withoutDlc())));

    test("should list the DLC's achievements too, and ask for them once, whatever is kept of the signed-in page", async () => {
      const pageFetch = answer(() => new Response(achievementsPage));
      await memoizedFetches.set(pageUrl, withoutDlc());

      expect(await listed()).toEqual(everyTitle);
      await memoizedFetches.set(pageUrl, withoutDlc());
      expect(await listed()).toEqual(everyTitle);
      expect(pageFetch).toHaveBeenCalledOnce();
    });

    test.each<[string, () => Response]>([
      ['refuses it', () => new Response('', { status: 403 })],
      [
        "can't be reached",
        () => {
          throw new TypeError('Failed to fetch');
        }
      ],
      ['lists none', () => new Response(emptyPage)]
    ])(
      'should read the signed-in page when the site %s signed out, asking signed out again next time',
      async (_, no) => {
        answer(no);
        expect(await listed()).toEqual(everyTitle.slice(0, 2));

        answer(() => new Response(achievementsPage));
        expect(await listed()).toEqual(everyTitle);
      }
    );
  });

  // Opus Castle's page as its owner sees it: every one of its 46 achievements won but Pathfinder, its DLC's among them
  describe('on a visit to the page', () => {
    const gameUrl = 'https://www.trueachievements.com/game/Opus-Castle';
    const icons = (address = '/smaps/1_G1_1_1.jpg'): string =>
      `<style>.sms1 { background: url('${address}'); }</style>`;
    const visit = (view = 'won-with-dlc-not-won-status', ending = ''): void => {
      setHtml(`@ta-x-test-views/game-achievements/${view}.html`, { url: `${gameUrl}/achievements${ending}` });
      required(document.querySelector('main')).insertAdjacentHTML('beforeend', icons());
    };

    // As the site gives it signed out: in the game's own order, each one worded as still to do
    type Change = (page: Document, pathfinder: Element) => void;
    const signedOut = (change: Change = () => undefined): Document => {
      const page = readFixtureDocument('@ta-x-test-views/game-achievements/won-with-dlc.html');
      required(page.querySelector('main')).insertAdjacentHTML('beforeend', icons());
      page.querySelectorAll('main ul.ach-panels').forEach((list) => list.append(...[...list.children].reverse()));
      page.querySelectorAll('li.w').forEach((row) => {
        row.classList.remove('w');
        required(row.querySelector('p')).textContent = 'Still to do';
      });
      change(page, required(page.querySelector('li.nw')));
      return page;
    };
    // Read once, as most tests want it unchanged and it's a large page
    const unchanged = signedOut();
    const achievements = readGameAchievements(unchanged);
    const upToDate = (): GameAchievement[] => achievements;

    // A staff page asked for it before the visit. What the fetch is called with afterwards is what the visit cost
    const keepCopy = async (change?: Change) => {
      const pageFetch = answerWith((change ? signedOut(change) : unchanged).documentElement.outerHTML);
      await getGamePage(gameUrl);
      return pageFetch;
    };

    test.each([
      { status: 'All', view: 'won-with-dlc' },
      { status: 'Won', view: 'won-with-dlc-won-status' },
      { status: 'Not Won', view: 'won-with-dlc-not-won-status' }
    ])("should keep the copy's order, wording and unlisted achievements, set to $status", async ({ view }) => {
      const pageFetch = await keepCopy();
      visit(view);

      await updateAchievementsCopy();

      expect(await achievementsOf(gameUrl)).toEqual(upToDate());
      expect(pageFetch).toHaveBeenCalledOnce();
    });

    test("should keep the DLC's achievements when the page leaves them out", async () => {
      const pageFetch = await keepCopy();
      visit('won-with-dlc');
      document.querySelectorAll('.pnl-hd.dlc ~ ul.ach-panels').forEach((list) => list.remove());
      expect(document.querySelectorAll('main ul.ach-panels a.title')).toHaveLength(43);

      await updateAchievementsCopy();

      expect(await achievementsOf(gameUrl)).toEqual(upToDate());
      expect(pageFetch).toHaveBeenCalledOnce();
    });

    test('should keep the copy when the page lists none, set to Not Won with every one won', async () => {
      const pageFetch = await keepCopy();
      visit();
      document.querySelectorAll('main ul.ach-panels').forEach((list) => list.remove());

      await updateAchievementsCopy();

      expect(await achievementsOf(gameUrl)).toEqual(upToDate());
      expect(pageFetch).toHaveBeenCalledOnce();
    });

    // The page is set to Not Won, so it lists only Pathfinder
    const oldTitle: Change = (_, pathfinder) => {
      required(pathfinder.querySelector('a.title')).textContent = 'Path Finder';
    };
    test.each<[string, Change]>([
      ['title', oldTitle],
      [
        'address',
        (_, pathfinder) => {
          required(pathfinder.querySelector('a.title')).setAttribute('href', '/a374832/path-finder-achievement');
        }
      ],
      [
        'description',
        (_, pathfinder) => {
          required(pathfinder.querySelector('p')).textContent = 'Unlock everything';
        }
      ],
      [
        'place on the icon sheet',
        (_, pathfinder) => {
          pathfinder.id = '37_37_0';
        }
      ]
    ])("should bring an achievement's old %s up to date from the page", async (_, change) => {
      const pageFetch = await keepCopy(change);
      expect(await achievementsOf(gameUrl)).not.toEqual(upToDate());
      visit();

      await updateAchievementsCopy();

      expect(await achievementsOf(gameUrl)).toEqual(upToDate());
      expect(pageFetch).toHaveBeenCalledOnce();
    });

    test('should bring the icon sheet up to date from the page', async () => {
      const pageFetch = await keepCopy((page) => {
        required(page.querySelector('main style')).outerHTML = icons('/smaps/1_G1_1_2.jpg');
      });
      visit('won-with-dlc');

      await updateAchievementsCopy();

      expect(await achievementsOf(gameUrl)).toEqual(upToDate());
      expect(pageFetch).toHaveBeenCalledOnce();
    });

    test('should bring the platforms up to date from the page', async () => {
      const pageFetch = await keepCopy();
      expect((await getGamePage(gameUrl)).platforms).toEqual([]);
      visit();
      // The saved page has no Game Information, so another game's
      const asdivineDios = readFixtureDocument('@ta-x-test-views/game-achievements/asdivine-dios-for-walkthrough.html');
      required(document.querySelector('main')).append(
        document.importNode(required(asdivineDios.querySelector('.gameinfo')), true)
      );

      await updateAchievementsCopy();

      expect((await getGamePage(gameUrl)).platforms).toEqual(['Xbox One', 'Xbox Series X|S', 'Windows']);
      expect(pageFetch).toHaveBeenCalledOnce();
    });

    // Won, it's worded as done, so its description isn't the one to keep
    const tape = 'a.title[href*="/invocation-tape-"]';
    test('should bring the title of one won up to date, keeping the description it had', async () => {
      const pageFetch = await keepCopy((page) => {
        required(page.querySelector(tape)).textContent = 'Invocation Cassette';
      });
      visit('won-with-dlc');

      await updateAchievementsCopy();

      expect(await achievementsOf(gameUrl)).toEqual(upToDate());
      expect(pageFetch).toHaveBeenCalledOnce();
    });

    // The page doesn't show where one the copy hasn't got goes, or how it was worded before it was won. It says how many
    // the game has, so it shows when the copy is wrong about one it doesn't list
    test.each<[string, string, Change]>([
      [
        'lacks one the game has gained',
        'won-with-dlc',
        (page) => required(page.querySelector(tape)?.closest('li')).remove()
      ],
      [
        'has one the game has replaced',
        'won-with-dlc-not-won-status',
        (_, pathfinder) => {
          required(pathfinder.querySelector('a.title')).setAttribute('href', '/a1/replaced-achievement');
        }
      ],
      [
        "lacks one the page doesn't list",
        'won-with-dlc-not-won-status',
        (page) => required(page.querySelector('li.nw ~ li')).remove()
      ],
      [
        'has one the game has lost',
        'won-with-dlc',
        (_, pathfinder) => {
          const lost = pathfinder.cloneNode(true) as Element;
          required(lost.querySelector('a.title')).setAttribute('href', '/a1/lost-achievement');
          pathfinder.after(lost);
        }
      ]
    ])('should drop the copy when it %s, for the next read to ask again', async (_, view, change) => {
      const pageFetch = await keepCopy(change);
      visit(view);

      await updateAchievementsCopy();
      await getGamePage(gameUrl);

      expect(pageFetch).toHaveBeenCalledTimes(2);
    });

    test("should drop the copy when the page doesn't say how many achievements the game has", async () => {
      const pageFetch = await keepCopy();
      visit();
      document.querySelectorAll('[title="Maximum achievements"]').forEach((total) => total.remove());

      await updateAchievementsCopy();
      await getGamePage(gameUrl);

      expect(pageFetch).toHaveBeenCalledTimes(2);
    });

    // The copy is kept at the plain address, whichever one the page is visited at
    test.each(['?gamerid=96119', '?gamerid=0&filter=1', '#top'])(
      'should bring the copy up to date when the page is visited at an address ending in %s',
      async (ending) => {
        const pageFetch = await keepCopy(oldTitle);
        visit('won-with-dlc', ending);

        await updateAchievementsCopy();

        expect(await achievementsOf(gameUrl)).toEqual(upToDate());
        expect(pageFetch).toHaveBeenCalledOnce();
      }
    );

    // The features change it while the copy is read
    test('should read the page as it was parsed, not as it is once the copy is read', async () => {
      await keepCopy(oldTitle);
      visit('won-with-dlc');

      const updating = updateAchievementsCopy();
      required(document.querySelector('main li.nw a.title')).textContent = 'Changed since';
      document.querySelectorAll('main li.w').forEach((row) => row.classList.remove('w'));
      document.querySelectorAll('[title="Maximum achievements"]').forEach((total) => total.remove());
      await updating;

      expect(await achievementsOf(gameUrl)).toEqual(upToDate());
    });

    test('should still ask again a day after the copy was fetched, however often the page is visited', async () => {
      useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-24T12:00:00Z') });
      const pageFetch = await keepCopy();
      vi.setSystemTime(new Date('2026-11-25T11:59:00Z'));
      visit();
      await updateAchievementsCopy();
      await getGamePage(gameUrl);
      expect(pageFetch).toHaveBeenCalledOnce();

      vi.setSystemTime(new Date('2026-11-25T12:01:00Z'));
      await getGamePage(gameUrl);

      expect(pageFetch).toHaveBeenCalledTimes(2);
    });

    test('should keep nothing when no staff page has asked for the game', async () => {
      visit('won-with-dlc');

      await updateAchievementsCopy();
      const pageFetch = await keepCopy();

      expect(pageFetch).toHaveBeenCalledOnce();
      expect(await achievementsOf(gameUrl)).toEqual(upToDate());
    });

    test("should look for no copy on a page that isn't a game's achievements page", async () => {
      setHtml('@ta-x-test-views/game-dlc/won.html', { url: `${gameUrl}/dlc` });
      const get = vi.spyOn(memoizedFetches, 'get');

      await updateAchievementsCopy();

      expect(get).not.toHaveBeenCalled();
    });
  });
});
