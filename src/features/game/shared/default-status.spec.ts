import { arriveFrom, find, recordEvents, required, setHtml, setSettings, stillParsing, tick } from '@ta-x-test';

import { changeToDefaultStatus as onAchievements } from '../achievements/default-status';
import { changeToDefaultStatus as onChallenges } from '../challenges/default-status';
import { changeToDefaultStatus as onDlc } from '../dlc/default-status';

interface Page {
  run: () => Promise<boolean>;
  url: string;
  // Has the site's status filter with one item not won, showing another status than the ones picked here
  fixture: string;
}

const achievements: Page = {
  run: onAchievements,
  url: 'https://www.trueachievements.com/game/Gears-of-War-4/achievements',
  fixture: 'game-achievements/won-with-dlc-not-won-status'
};
const challenges: Page = {
  run: onChallenges,
  url: 'https://www.trueachievements.com/game/Sea-of-Thieves/challenges',
  fixture: 'game-challenges/won-with-dlc'
};
const dlc: Page = {
  run: onDlc,
  url: 'https://www.trueachievements.com/game/Gears-of-War-3/dlc',
  fixture: 'game-dlc/won'
};
const oneDlc: Page = { ...dlc, url: `${dlc.url}/Horde-Command-Pack` };

// The status a game's page opens on: achievements, challenges and DLC, each by its own settings
describe('game default status', () => {
  let clicked: string[];

  // The page arrived at from the game's hub, or from `referrer` (each radio's click is a post back on the site)
  const arrive = (
    { url, fixture }: Page,
    referrer = url.slice(0, url.indexOf('/', url.indexOf('/game/') + 6))
  ): void => {
    setHtml(`@ta-x-test-views/${fixture}.html`, { url });
    arriveFrom(referrer);
    vi.spyOn(document, 'cookie', 'get').mockReturnValue('GamerID=52877');
    clicked = recordEvents('click', (event) => (event.target as HTMLElement).id);
  };

  const defaultTo = (page: string, value: string, on = true): Record<string, unknown> => ({
    [`game.${page}.defaultStatus`]: on,
    [`game.${page}.defaultStatusValue`]: value
  });
  const defaultWon = (): void => setSettings(defaultTo('achievements', 'rdoWonAchievements'));
  const dlcOverride = { 'game.dlc.overrideAchievementsPageSettings': true };

  // The list's items, taken out so a spec can put them back as the parser would, one at a time
  const takeItems = (): { list: HTMLElement; items: HTMLLIElement[] } => {
    const list = find<HTMLElement>('.ach-panels');
    const items = [...list.querySelectorAll<HTMLLIElement>(':scope > li')];
    items.forEach((item) => item.remove());

    return { list, items };
  };

  test.each([
    { name: 'the achievements', page: achievements, settings: defaultTo('achievements', 'rdoWonAchievements') },
    { name: 'the challenges', page: challenges, settings: defaultTo('challenges', 'rdoWonChallenges') },
    {
      name: "one DLC's page, by its own default with its override on",
      page: oneDlc,
      settings: {
        ...defaultTo('achievements', 'rdoWonAchievements'),
        ...dlcOverride,
        ...defaultTo('dlc', 'rdoNotWonAchievements')
      }
    },
    {
      name: "the signed-in gamer's own DLC, though its address names them, by the achievements' default",
      page: { ...dlc, url: `${dlc.url}?gamerid=52877` },
      settings: defaultTo('achievements', 'rdoWonAchievements')
    }
  ])('should pick the default on $name', async ({ page, settings }) => {
    setSettings(settings);
    arrive(page);

    expect(await page.run()).toBe(true);
    expect(clicked).toEqual([Object.values(settings).at(-1)]);
  });

  // True would leave the page's other tasks to a page that never comes
  test("should put the filter back, and say nothing was posted, when the site's click handler fails", async () => {
    defaultWon();
    arrive(achievements);
    find('#rdoWonAchievements').addEventListener('click', () => window.dispatchEvent(new ErrorEvent('error')));

    expect(await onAchievements()).toBe(false);
    expect(clicked).toEqual(['rdoWonAchievements']);
    expect(find<HTMLInputElement>('#rdoWonAchievements').checked).toBe(false);
    expect(find<HTMLInputElement>('#rdoNotWonAchievements').checked).toBe(true);
  });

  // Each with a status chosen that isn't the page's, so it's what's named that stops it
  test.each([
    {
      name: "the achievements' default is off",
      page: achievements,
      settings: defaultTo('achievements', 'rdoWonAchievements', false)
    },
    {
      name: "the challenges' default is off",
      page: challenges,
      settings: defaultTo('challenges', 'rdoWonChallenges', false)
    },
    {
      name: "the DLC's inherited default is off",
      page: dlc,
      settings: defaultTo('achievements', 'rdoWonAchievements', false)
    },
    {
      name: "the DLC's own default is off, though the achievements' is on",
      page: dlc,
      settings: {
        ...defaultTo('achievements', 'rdoWonAchievements'),
        ...dlcOverride,
        ...defaultTo('dlc', 'rdoNotWonAchievements', false)
      }
    },
    // Each radio's click is a post back, so clicking the one already showing would reload the page for nothing
    {
      name: 'the page already shows it',
      page: achievements,
      settings: defaultTo('achievements', 'rdoNotWonAchievements')
    },
    {
      name: "they're another gamer's achievements",
      page: { ...achievements, url: `${achievements.url}?gamerid=12345` },
      settings: defaultTo('achievements', 'rdoWonAchievements')
    },
    {
      name: "they're another gamer's challenges",
      page: { ...challenges, url: `${challenges.url}?gamerid=12345` },
      settings: defaultTo('challenges', 'rdoWonChallenges')
    },
    {
      name: "they're another gamer's DLC",
      page: { ...dlc, url: `${dlc.url}?gamerid=12345` },
      settings: defaultTo('achievements', 'rdoWonAchievements')
    },
    {
      // Every challenge in the list is won (the Won filter's list); its heading row is an <li class="heading">, not .w
      name: 'only the "Expired Challenges" heading isn\'t won',
      page: { ...challenges, fixture: 'game-challenges/won-with-dlc-won-status' },
      settings: defaultTo('challenges', 'rdoNotWonChallenges')
    }
  ])('should leave the filter alone when $name', async ({ page, settings }) => {
    setSettings(settings);
    arrive(page);

    expect(await page.run()).toBe(false);
    expect(clicked).toEqual([]);
  });

  test("should leave the user's own pick alone after its post back, which arrives from the page itself", async () => {
    // Without this, picking All on a DLC page had the default picked again over it
    defaultWon();
    arrive(achievements, achievements.url);

    expect(await onAchievements()).toBe(false);
    expect(clicked).toEqual([]);
  });

  describe('while the page is still being parsed', () => {
    test('should pick the default as soon as one item not won is parsed, without waiting for the rest', async () => {
      defaultWon();
      arrive(achievements);
      stillParsing();
      // A won item first (a copy of the fixture's item not won), then the one not won
      const { list, items } = takeItems();
      const [notWon] = items;
      const won = notWon.cloneNode(true) as HTMLLIElement;
      won.classList.replace('nw', 'w');
      list.append(won);

      const posting = onAchievements();
      await tick();

      expect(clicked).toEqual([]);

      list.append(notWon);

      expect(await posting).toBe(true);
      expect(clicked).toEqual(['rdoWonAchievements']);
    });

    test('should wait for the status filter when it is not parsed yet', async () => {
      defaultWon();
      arrive(achievements);
      stillParsing();
      const radio = find('#rdoWonAchievements');
      const [parent, next] = [radio.parentElement, radio.nextSibling];
      radio.remove();

      const posting = onAchievements();
      await tick();
      required(parent).insertBefore(radio, next);

      expect(await posting).toBe(true);
      expect(clicked).toEqual(['rdoWonAchievements']);
    });

    test('should give up once the page is parsed without the status filter', async () => {
      defaultWon();
      arrive(achievements);
      const finishParsing = stillParsing();
      find('#rdoWonAchievements').remove();

      const posting = onAchievements();
      finishParsing();

      expect(await posting).toBe(false);
      expect(clicked).toEqual([]);
    });
  });
});
