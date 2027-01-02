import { faCalendar } from '@fortawesome/free-solid-svg-icons/faCalendar';
import { faComments } from '@fortawesome/free-solid-svg-icons/faComments';
import { faStar } from '@fortawesome/free-solid-svg-icons/faStar';
import { faThumbsDown } from '@fortawesome/free-solid-svg-icons/faThumbsDown';
import { faThumbsUp } from '@fortawesome/free-solid-svg-icons/faThumbsUp';
import * as storage from '@ta-x-storage';
import {
  accessibilityViolations,
  click,
  expectAppliesLive,
  find,
  findByText,
  neverFinds,
  openTab,
  setHtml,
  setSettings,
  siteViolations,
  submitAsk,
  tick,
  useFakeTimers,
  withoutUniqueIds
} from '@ta-x-test';
import { hideClass } from '@ta-x-ui';

import {
  getGuideLinks,
  guideSitesStyles,
  linkImports,
  setGuideLinks,
  slowImportAfter,
  TabbedSectionStyles
} from '../shared';
import { guideLinkSelectors, importTabFor, slowImportText } from '../shared/guide-sites/guide-links.spec-helpers';
import { movesFrom } from '../shared/guide-sites/keep-in-place.spec-helpers';

import {
  gta6,
  handOverReviewFixture,
  linkReviews,
  openReviewsWith,
  readReviewFixture
} from './extra-reviews.spec-helpers';
import { importReviews } from './import-reviews';
import { handOverImportedReview, importedReviews } from './imported-reviews';
import styles from './styles';

// The review icons by their path
const iconNames = new Map(
  [faCalendar, faThumbsUp, faThumbsDown, faComments, faStar].map((icon) => [String(icon.icon[4]), icon.iconName])
);

describe('game/extra-reviews/import-reviews', () => {
  const { extraReviews } = storage.settings.game;
  const { xboxGuide, xboxReview } = gta6;

  const section = (): Element | null => document.querySelector(`.${styles.extraReviews}`);
  const tabs = (): [string, string | null][] =>
    [...document.querySelectorAll(`.${styles.extraReviews} [role="tab"]`)].map((tab) => [
      tab.textContent,
      tab.getAttribute('aria-selected')
    ]);
  const copied = (): Element[] => [...document.querySelectorAll(`main ul.posts > li.${styles.copiedReview}`)];
  // A copied review's lines under the reviewer in its gamer column
  const gamerLines = (review: Element): string[] =>
    [...review.querySelectorAll('.gamer > .info > span')].map((line) => line.textContent.trim());
  // In the tab shown (a tab once shown stays built)
  const ringText = (): string[] =>
    [
      ...document.querySelectorAll(
        `.${styles.extraReviews} [data-tab-visible] .${styles.extraReviewsVerdict} svg.progress-ring text`
      )
    ].map((text) => text.textContent);
  const rowStatus = (): string[] =>
    [...document.querySelectorAll(`.${styles.extraReviews} [data-tab-visible] ${guideLinkSelectors.row} > span`)].map(
      (status) => status.textContent
    );
  // The open tab's score bars: a staff review's sub-scores, or the players' ratings breakdown
  const bars = (): string[] =>
    [...document.querySelectorAll(`.${styles.extraReviews} [data-tab-visible] .${styles.scoreBars} > li`)].map(
      // Its name and number (what the review says about it, under it, is ScoreBars' spec)
      (bar) =>
        [...bar.children]
          .slice(0, 3)
          .map((part) => part.textContent)
          .join('')
    );
  // A copied review's icons, by the Font Awesome icon each draws, in page order; and none of the site's (i.fa)
  const reviewIcons = (review: Element): string[] => {
    expect(review.querySelector('i.fa')).toBeNull();
    return [...review.querySelectorAll(`svg.${styles.reviewIcon} > path, svg.${guideSitesStyles.siteIcon} > path`)].map(
      (path) => iconNames.get(path.getAttribute('d') ?? '') ?? 'other'
    );
  };
  const page = (): string => withoutUniqueIds(document.body.innerHTML);

  test('should have the page load again on Back once another page has changed a guide link', async () => {
    const reloadOnReturn = vi.spyOn(storage, 'reloadOnReturn');

    await openReviewsWith(importReviews);

    expect(reloadOnReturn).toHaveBeenCalledExactlyOnceWith([
      'gameAchievementsXboxAchievementsGuideUrl',
      'gameAchievementsPlaystationTrophiesGuideUrl',
      'gameAchievementsGamertagNationGuideUrl',
      'gameAchievementsPsnProfilesGuideUrl',
      'gameAchievementsRelatedGuideUrl'
    ]);
  });

  // A game's Reviews tab on TrueAchievements, with the given sites on
  const openReviews = (fixture?: string, game?: string, on?: Record<string, boolean>): Promise<void> =>
    openReviewsWith(importReviews, fixture, game, on);

  test("should add a site's tab and copied review on, take them away exactly off, and add them again", async () => {
    linkReviews();
    await openReviews();
    expect(section()).toBeNull();

    await expectAppliesLive(extraReviews.showXboxAchievementsReviews, page);

    expect(tabs()).toEqual([['Xbox Achievements', 'true']]);
    expect(copied()).toHaveLength(1);
  });

  test("should show the site's verdict and score in its tab, and copy its review to the top of the game's reviews", async () => {
    linkReviews();
    await openReviews(undefined, undefined, { showXboxAchievementsReviews: true });

    expect(ringText()).toEqual(['100%']);
    expect(bars()).toEqual(['Audio100%', 'Visuals100%', 'Playability100%', 'Delivery100%', 'Achievements5%']);
    expect(rowStatus()).toEqual(['Review, 100%']);

    const [review] = copied();
    expect(review).toBe(find('main ul.posts').firstElementChild);
    // The gamer column as a TrueAchievements review's: the reviewer, linking to their page on the site, then the date
    // as TrueAchievements writes its own, and where it came from
    expect(find('.gamer > a', review).textContent).toBe('Dan Webb');
    expect(find('.gamer > a', review).getAttribute('href')).toBe('https://www.xboxachievements.com/author/dan-webb/');
    expect(gamerLines(review)).toEqual(['18 Nov 2026', 'This review was imported from XboxAchievements.com']);
    expect(find('article .body p', review).textContent).toMatch(/^“Sed non quis irure laborum esse non veniam sint/);
    // One review: no top bar, which holds only a site's pagination
    expect(review.querySelector(':scope > article > .info')).toBeNull();
    expect(find('article .body', review).querySelectorAll('p')).toHaveLength(4);
    expect(find(`.gamer > svg.${guideSitesStyles.xboxAchievementsIcon}`, review).tagName).toBe('svg');
    // Our icon on the date, never the site's Font Awesome glyphs
    expect(reviewIcons(review)).toEqual(['calendar']);
    // The site's own user review stays, below
    expect(find('main ul.posts > li.review:not([class*="ta-x"])').id).toBe('c2100368');
  });

  test("should copy every site's review, in the sites' order, whichever tab is chosen", async () => {
    linkReviews();
    await openReviews(undefined, undefined, { showXboxAchievementsReviews: true, showGamertagNationReviews: true });

    expect(tabs()).toEqual([
      ['Xbox Achievements', 'true'],
      ['Gamertag Nation', 'false']
    ]);
    expect(copied().map((review) => find('.gamer > a', review).textContent)).toEqual(['Dan Webb', 'dav1dpri0r']);

    click(findByText(`.${styles.extraReviews} [role="tab"]`, 'Gamertag Nation'));

    expect(ringText()).toEqual(['4.96 / 5']);
    // The ratings breakdown under the average, as a staff review's sub-scores are
    expect(bars()).toEqual(['5 stars84%', '4 stars9%', '3 stars0%', '2 stars9%', '1 star0%']);
    expect(rowStatus()).toEqual(['1 review']);
    expect(copied().map((review) => find('.gamer > a', review).textContent)).toEqual(['Dan Webb', 'dav1dpri0r']);
    // The player in the gamer column, as a staff review's author is, linking to their profile; their review and rating
    // in the body
    const [, review] = copied();
    expect(find('.gamer > a', review).textContent).toBe('dav1dpri0r');
    expect(find('.gamer > a', review).getAttribute('href')).toBe('https://www.gamertagnation.com/member/dav1dpri0r');
    expect(gamerLines(review)).toEqual(['26 Nov 2026', 'This review was imported from GamertagNation.com']);
    // No title (Infrequent highs.): the review's text first
    expect(find('.body', review).firstElementChild?.tagName).toBe('P');
    expect(findByText('.body a', 'Read more', review).getAttribute('href')).toBe(
      'https://www.gamertagnation.com/review.php?r=1272'
    );
    expect(find('.body > .icon-rating', review).textContent).toBe(' 2');
  });

  describe('a site with several copied reviews (PlaystationTrophies)', () => {
    // Thor, which has no reviews on TrueAchievements, linked to PlaystationTrophies' GTA 6 and Adventure Time reviews,
    // both read: the cases where each copied review once made its own list, or took the other's away with its own
    const gta6 = 'https://www.playstationtrophies.org/game/grand-theft-auto-6/review/';
    const adventureTime =
      'https://www.playstationtrophies.org/game/adventure-time-explore-the-dungeon-because-i-dont-know/review/';
    const pager = (): string[] =>
      [...document.querySelectorAll(`li.${styles.copiedReview} ul.pagination > li`)].map(
        (page) => `${page.className}:${page.textContent}`
      );
    // Each copied review's reviewer
    const copiedReviewers = (): string[] =>
      [...document.querySelectorAll(`main .game-review-holder > ul.posts > li.${styles.copiedReview}`)].map(
        (review) => find('.gamer > a', review).textContent
      );

    beforeEach(async () => {
      setGuideLinks('gameAchievementsPlaystationTrophiesGuideUrl', 'Thor-God-of-Thunder', [
        'https://www.playstationtrophies.org/game/grand-theft-auto-6/guide/',
        'https://www.playstationtrophies.org/game/adventure-time-explore-the-dungeon-because-i-dont-know/guide/'
      ]);
      for (const [url, fixture] of [
        [gta6, 'gta-6'],
        [adventureTime, 'adventure-time']
      ]) {
        handOverReviewFixture(`playstation-trophies-review/${fixture}`, url);
      }

      await openReviews('thor-no-reviews', 'Thor-God-of-Thunder', { showPlaystationTrophiesReviews: true });
    });

    test('should show one review at a time, in one list, with the pagination and the verdict following it', () => {
      expect(document.querySelectorAll('main .game-review-holder > ul.posts')).toHaveLength(1);
      expect(copiedReviewers()).toEqual(['Dan Webb']);
      expect(pager()).toEqual(['prevnext:<', 'current:1', ':2', 'prevnext:>']);
      expect(ringText()).toEqual(['100%']);

      const event = click(findByText(`li.${styles.copiedReview} ul.pagination a`, '2'));

      expect(event.defaultPrevented).toBe(true);
      expect(document.querySelectorAll('main .game-review-holder > ul.posts')).toHaveLength(1);
      expect(copiedReviewers()).toEqual(['Lee Abrahams']);
      expect(pager()).toEqual(['prevnext:<', ':1', 'current:2', 'prevnext:>']);
      expect(ringText()).toEqual(['40%']);
    });

    test('should keep the pagination where it was clicked when the next review, of another height, is shown', () => {
      const scrollBy = movesFrom(`li.${styles.copiedReview} > article > .info`, 400, 650);

      click(findByText(`li.${styles.copiedReview} ul.pagination a`, '2'));

      expect(scrollBy.mock.calls).toEqual([[0, 250]]);
    });

    test('should keep the other review when the one shown is removed, dropping the pagination', () => {
      click(
        find(
          guideLinkSelectors.removeLink,
          find(`.${styles.extraReviews} [data-tab-visible] ${guideLinkSelectors.row}`)
        )
      );

      expect(copiedReviewers()).toEqual(['Lee Abrahams']);
      expect(pager()).toEqual([]);
      expect(ringText()).toEqual(['40%']);
    });

    test('should stay on the page shown when another page is linked, rather than going back to the first', async () => {
      const minecraft = 'https://www.playstationtrophies.org/game/minecraft/review/';
      handOverReviewFixture('playstation-trophies-review/gta-6', minecraft);
      click(findByText(`li.${styles.copiedReview} ul.pagination a`, '2'));
      const tab = find(`.${styles.extraReviews} [data-tab-visible]`);

      click(find(guideLinkSelectors.addLink, tab));
      await vi.waitFor(() => find('input[type="submit"]', tab));
      submitAsk(tab, 'https://www.playstationtrophies.org/game/minecraft/guide/');
      await vi.waitFor(() => expect(pager()).toEqual(['prevnext:<', ':1', 'current:2', ':3', 'prevnext:>']));

      expect(copiedReviewers()).toEqual(['Lee Abrahams']);
    });
  });

  test("should show the site's community rating in a ring beside the staff score, each named", async () => {
    // Gears of War's XboxAchievements review, read with its community rating, linked on Thor's page (the capture
    // with no reviews)
    const gears = 'https://www.xboxachievements.com/game/gears-of-war/review/';
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Thor-God-of-Thunder', [
      'https://www.xboxachievements.com/game/gears-of-war/guide/'
    ]);
    const read = readReviewFixture('xbox-achievements-review/gears-of-war', gears);
    if (read.kind !== 'staff') {
      throw new Error('gears-of-war read no review');
    }
    // Its score from the side column's header, which the condensed page leaves out
    handOverImportedReview(gears, { ...read, score: { text: '96%', share: 0.96 } });
    await openReviews('thor-no-reviews', 'Thor-God-of-Thunder', { showXboxAchievementsReviews: true });

    expect(
      [...document.querySelectorAll(`.${styles.extraReviews} [data-tab-visible] .${styles.reviewScore}`)].map(
        (ring) => [
          find('svg.progress-ring text', ring).textContent,
          [...ring.querySelectorAll(':scope > span')].map((line) => line.textContent)
        ]
      )
    ).toEqual([
      ['96%', ['Staff']],
      ['9 / 10', ['Community', 'based on 4,455 ratings']]
    ]);
  });

  describe("a player's votes and comments (Gamertag Nation)", () => {
    const topBar = (): Element => find(`li.${styles.copiedReview} > article > .info`);
    const buttons = (): string[][] =>
      [...topBar().querySelectorAll(':scope > a')].map((button) => [
        button.className,
        button.textContent.trim(),
        button.getAttribute('title') ?? '',
        button.getAttribute('href') ?? ''
      ]);

    // Gears of War, linked to its player reviews on Gamertag Nation (the first with 3 comments, the second with none),
    // read with the given number of them, linked on Thor's page (the capture with no reviews)
    const openGearsOfWar = async (reviews: number): Promise<void> => {
      const gears = 'https://www.gamertagnation.com/game/gears-of-war/reviews/';
      setGuideLinks('gameAchievementsGamertagNationGuideUrl', 'Thor-God-of-Thunder', [
        'https://www.gamertagnation.com/game/gears-of-war/guides/'
      ]);
      const read = readReviewFixture('gamertag-nation-reviews/gears-of-war', gears);
      if (read.kind !== 'players') {
        throw new Error('gears-of-war read no reviews');
      }
      handOverImportedReview(gears, { ...read, reviews: read.reviews.slice(0, reviews) });
      await openReviews('thor-no-reviews', 'Thor-God-of-Thunder', { showGamertagNationReviews: true });
    };

    test("should show them without pagination on a site's only review, which alone has no top bar", async () => {
      await openGearsOfWar(1);

      expect(buttons().map(([kind, number]) => [kind, number])).toEqual([
        ['pos', '28'],
        ['neg', '1'],
        ['cmt', '3']
      ]);
      expect(topBar().querySelector('ul.pagination')).toBeNull();
      // Our icons, never the site's Font Awesome glyphs: the date, the votes and comments, the rating
      expect(reviewIcons(find(`li.${styles.copiedReview}`))).toEqual([
        'calendar',
        'thumbs-up',
        'thumbs-down',
        'comments',
        'star'
      ]);
    });

    test("should show them as the site's own review buttons, opening the review, with the pagination after them", async () => {
      await openGearsOfWar(3);

      expect(buttons()).toEqual([
        ['pos', '28', 'Up votes on Gamertag Nation', 'https://www.gamertagnation.com/review.php?r=20'],
        ['neg', '1', 'Down votes on Gamertag Nation', 'https://www.gamertagnation.com/review.php?r=20'],
        ['cmt', '3', '3 comments', 'https://www.gamertagnation.com/review.php?r=20#comments']
      ]);
      // The pagination last, which the stylesheet puts on the right
      expect(topBar().lastElementChild?.matches('ul.pagination')).toBe(true);

      click(findByText(`li.${styles.copiedReview} ul.pagination a`, '2'));

      expect(buttons().map(([kind, number, title]) => [kind, number, title])).toEqual([
        ['pos', '16', 'Up votes on Gamertag Nation'],
        ['neg', '14', 'Down votes on Gamertag Nation'],
        ['cmt', '0', '0 comments']
      ]);
    });
  });

  test("should make the review list on a game with no reviews yet, above the site's notice, and take it away again", async () => {
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Thor-God-of-Thunder', [xboxGuide]);
    handOverReviewFixture('xbox-achievements-review/gta-6', xboxReview);
    await openReviews('thor-no-reviews', 'Thor-God-of-Thunder');

    await expectAppliesLive(extraReviews.showXboxAchievementsReviews, page);

    expect(find('main .game-review-holder > ul.posts + #oWarnings').id).toBe('oWarnings');
    expect(copied()).toHaveLength(1);
  });

  describe('on a game whose official review the site shows in full, as it has no user reviews', () => {
    const game = 'Adventure-Time-Explore-the-Dungeon-Because-IDK';
    const fullReview = (): HTMLElement => find('main .game-review-holder > article.newsitem');
    const sideSections = (): string[] => [...find('.main aside').children].map((section) => section.className);

    test("should draw the side column's Official Site Review above the section while a review is copied, list the copy as on a game with no reviews, and put the page back exactly", async () => {
      setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', game, [xboxGuide]);
      handOverReviewFixture('xbox-achievements-review/gta-6', xboxReview);
      await openReviews('adventure-time-official-review-only', game);

      await expectAppliesLive(extraReviews.showXboxAchievementsReviews, page);

      expect(sideSections()).toEqual([
        `red news ${styles.officialReview}`,
        `${TabbedSectionStyles.tabbedSection} ${styles.extraReviews}`,
        'pink hotthreadlist bw'
      ]);
      expect(find('.main aside > section.red.news > article').textContent).toMatch(
        /^Ullamco, quis qui anim qui-enim Cupidatat Nisi.*Read full review$/
      );
      expect(fullReview().classList).toContain(hideClass);
      expect(copied()).toHaveLength(1);
      expect(find('main .game-review-holder > ul.posts + article.newsitem + #oWarnings').id).toBe('oWarnings');
    });

    test('should leave the full review where it is while no review is copied', async () => {
      await openReviews('adventure-time-official-review-only', game, { showXboxAchievementsReviews: true });

      expect(section()).not.toBeNull();
      expect(sideSections()).toEqual([
        `${TabbedSectionStyles.tabbedSection} ${styles.extraReviews}`,
        'pink hotthreadlist bw'
      ]);
      expect(fullReview().classList).not.toContain(hideClass);
    });

    // Our rule hides the Comments button's label, as on the review's own page; the link keeps it as its name
    test("should hide the full review's Comments label only from sight, adding no accessibility fault", async () => {
      setHtml('@ta-x-test-views/game-reviews/adventure-time-official-review-only.html', { styles: true });
      const share = find('.game-review-holder > article.newsitem > div.share');
      // Only the elements it sits in, and a longer limit than most: axe reads the whole page each time, which takes
      // seconds on a busy machine
      for (let part: Element = share; part.parentElement && part !== document.body; part = part.parentElement) {
        part.parentElement.replaceChildren(part);
      }
      const except = await siteViolations(share);

      expect(await accessibilityViolations(share, { except })).toEqual([]);
    }, 15_000);
  });

  test('should say when the site has no review at the linked page, copying nothing', async () => {
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'GForce', [
      'https://www.xboxachievements.com/game/g-force/guide/'
    ]);
    handOverImportedReview('https://www.xboxachievements.com/game/g-force/review/', { kind: 'not-found', readAt: 0 });

    await openReviews('g-force-user-review', 'GForce', { showXboxAchievementsReviews: true });

    expect(find(`.${styles.extraReviewsVerdict}`).textContent).toBe(
      'XboxAchievements.com has no review at this page. If the game has another address there, change the link below.'
    );
    expect(rowStatus()).toEqual(['Not found']);
    expect(copied()).toHaveLength(0);
  });

  test("should take any of the game's pages on the site, link its guide page, and read its review in a background tab", async () => {
    const tab = openTab();
    await openReviews(undefined, undefined, { showXboxAchievementsReviews: true });
    expect(copied()).toHaveLength(0);

    submitAsk(
      find(`.${styles.extraReviews} .${guideSitesStyles.guideLinks}`),
      'https://www.xboxachievements.com/game/grand-theft-auto-6/'
    );

    expect(getGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Grand-Theft-Auto-VI')).toEqual([xboxGuide]);
    // The tab opens once the review is found not to have been read already (an IndexedDB look-up)
    await vi.waitFor(() =>
      expect(GM_openInTab).toHaveBeenCalledExactlyOnceWith(importTabFor(xboxReview), expect.anything())
    );
    expect(rowStatus()).toEqual(['Importing…']);

    // The review page, open in the background tab, hands its review over
    handOverReviewFixture('xbox-achievements-review/gta-6', xboxReview);

    await vi.waitFor(() => expect(rowStatus()).toEqual(['Review, 100%']));
    expect(tab.close).toHaveBeenCalledOnce();
    expect(copied()).toHaveLength(1);
  });

  describe('adding a page to a site already linked (XboxAchievements, one page a game)', () => {
    const xboxTab = () => find(`.${styles.extraReviews} [data-tab-visible]`);
    // The tab's linked pages, as its rows link them
    const linkedPages = (): string[] =>
      [...xboxTab().querySelectorAll(`${guideLinkSelectors.row} > a[target="_blank"]`)].map(
        (link) => link.getAttribute('href') ?? ''
      );
    // Opens the tab's form with its pencil, and submits the page
    const addPage = async (value: string): Promise<void> => {
      click(find(guideLinkSelectors.addLink, xboxTab()));
      await vi.waitFor(() => find('input[type="submit"]', xboxTab()));
      submitAsk(xboxTab(), value);
    };

    beforeEach(async () => {
      linkReviews();
      await openReviews(undefined, undefined, { showXboxAchievementsReviews: true });
    });

    test("should replace its page with another game's, taking the old page's copied review away", async () => {
      openTab();
      const gearsOfWar = 'https://www.xboxachievements.com/game/gears-of-war/review/';

      await addPage(gearsOfWar);

      expect(linkedPages()).toEqual([gearsOfWar]);
      expect(copied()).toHaveLength(0);
      await vi.waitFor(() =>
        expect(GM_openInTab).toHaveBeenCalledExactlyOnceWith(importTabFor(gearsOfWar), expect.anything())
      );
      // The old page's review is forgotten, as no game links it now; Gamertag Nation's stays, still linked
      await vi.waitFor(async () => expect(await importedReviews.keys()).toEqual([gta6.gtnReviews]));
    });

    test('should import a removed page afresh when it is added again, as a removed guide page is', async () => {
      openTab();
      click(find(guideLinkSelectors.removeLink, find(guideLinkSelectors.row, xboxTab())));
      await vi.waitFor(async () => expect(await importedReviews.keys()).toEqual([gta6.gtnReviews]));

      submitAsk(xboxTab(), xboxReview);

      await vi.waitFor(() =>
        expect(GM_openInTab).toHaveBeenCalledExactlyOnceWith(importTabFor(xboxReview), expect.anything())
      );
      expect(rowStatus()).toEqual(['Importing…']);
    });

    test('should keep one row and one copy for the page it already links, reading nothing again', async () => {
      await addPage(xboxReview);

      expect(linkedPages()).toEqual([xboxReview]);
      expect(copied()).toHaveLength(1);
      await tick();
      expect(GM_openInTab).not.toHaveBeenCalled();
    });

    test("should refuse another site's page, still asking, and link nothing", async () => {
      await addPage('https://www.playstationtrophies.org/game/grand-theft-auto-6/review/');

      expect(find<HTMLInputElement>('input[type="submit"]', xboxTab()).value).toBe('Change');
      expect(linkedPages()).toEqual([xboxReview]);
      expect(getGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Grand-Theft-Auto-VI')).toEqual([xboxGuide]);
      expect(copied()).toHaveLength(1);
    });
  });

  describe("an import's other paths", () => {
    const gta6Review = () => readReviewFixture('xbox-achievements-review/gta-6', xboxReview);
    const form = () => find(`.${styles.extraReviews} .${guideSitesStyles.guideLinks}`);
    const slow = () => slowImportText(find(`.${styles.extraReviews}`));

    // The tab opens once the review is found not to have been read already (an IndexedDB look-up, which a first open
    // of the database makes longer than a timer step). Stepped without moving the clock, which vi.waitFor would move,
    // as a slow import's time counts from the tab opening
    const untilTabOpens = async (): Promise<void> => {
      for (let step = 0; step < 50 && vi.mocked(GM_openInTab).mock.calls.length === 0; step++) {
        await vi.advanceTimersByTimeAsync(0);
      }
    };

    test('should say where to look once an import has run a while, naming the review tab', async () => {
      openTab();
      await openReviews(undefined, undefined, { showXboxAchievementsReviews: true });
      useFakeTimers();

      submitAsk(form(), xboxReview);
      await untilTabOpens();
      expect(GM_openInTab).toHaveBeenCalledOnce();

      await vi.advanceTimersByTimeAsync(slowImportAfter - 1);
      expect(slow()).toBeNull();

      await vi.advanceTimersByTimeAsync(1);
      expect(slow()).toBe(
        'This is taking a while: check the review tab, or open the review page yourself and close that tab.'
      );
    });

    // As Extra Guides does: the import running finishes, and the one waiting its turn shows as not imported
    test("should import none of a site's pages waiting their turn once the site is turned off", async () => {
      const adventureTime =
        'https://www.playstationtrophies.org/game/adventure-time-explore-the-dungeon-because-i-dont-know/review/';
      setGuideLinks('gameAchievementsPlaystationTrophiesGuideUrl', 'Grand-Theft-Auto-VI', [
        'https://www.playstationtrophies.org/game/grand-theft-auto-6/guide/',
        'https://www.playstationtrophies.org/game/adventure-time-explore-the-dungeon-because-i-dont-know/guide/'
      ]);
      openTab();
      openTab();
      await openReviews(undefined, undefined, { showPlaystationTrophiesReviews: true });
      const importLinks = () => [
        ...document.querySelectorAll(`.${styles.extraReviews} ${guideLinkSelectors.importLink}`)
      ];
      await vi.waitFor(() => expect(importLinks()).toHaveLength(2));
      const [first, second] = importLinks();
      click(first);
      click(second);
      await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());
      expect(rowStatus()).toEqual(['Importing…', 'Waiting…']);

      setSettings({ 'game.extraReviews.showPlaystationTrophiesReviews': false });
      await tick();
      handOverReviewFixture(
        'playstation-trophies-review/gta-6',
        'https://www.playstationtrophies.org/game/grand-theft-auto-6/review/'
      );
      await tick();
      await tick();
      setSettings({ 'game.extraReviews.showPlaystationTrophiesReviews': true });
      await vi.waitFor(() => expect(rowStatus()).toEqual(['Review, 100%', 'Import']));

      expect(GM_openInTab).toHaveBeenCalledOnce();
      expect(GM_openInTab).not.toHaveBeenCalledWith(importTabFor(adventureTime), expect.anything());
    });

    test("should end the import when the review can't be read back, offering Import again", async () => {
      openTab();
      await openReviews(undefined, undefined, { showXboxAchievementsReviews: true });
      submitAsk(form(), xboxReview);
      await vi.waitFor(() => expect(GM_openInTab).toHaveBeenCalledOnce());
      vi.spyOn(importedReviews, 'get').mockRejectedValue(new Error('IndexedDB'));

      handOverImportedReview(xboxReview, gta6Review());

      await vi.waitFor(() => expect(rowStatus()).toEqual(['Import']));
    });

    test("should draw the section when a linked page's review can't be read, offering Import for it", async () => {
      linkReviews();
      vi.spyOn(importedReviews, 'get').mockRejectedValue(new Error('IndexedDB'));

      await openReviews(undefined, undefined, { showXboxAchievementsReviews: true });

      expect(rowStatus()).toEqual(['Import']);
      expect(copied()).toHaveLength(0);
    });

    test('should use a review already read, opening no tab', async () => {
      handOverImportedReview(xboxReview, gta6Review());
      await openReviews(undefined, undefined, { showXboxAchievementsReviews: true });

      submitAsk(form(), 'https://www.xboxachievements.com/game/grand-theft-auto-6/');

      await vi.waitFor(() => expect(rowStatus()).toEqual(['Review, 100%']));
      expect(GM_openInTab).not.toHaveBeenCalled();
      expect(copied()).toHaveLength(1);
    });

    test("should import a linked page that hasn't been read when its Import is clicked", async () => {
      openTab();
      setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Grand-Theft-Auto-VI', [xboxGuide]);
      await openReviews(undefined, undefined, { showXboxAchievementsReviews: true });
      expect(rowStatus()).toEqual(['Import']);

      click(find(guideLinkSelectors.importLink, find(`.${styles.extraReviews} ${guideLinkSelectors.row}`)));

      // Opened once it's the site's turn to import, straight away with none running
      await vi.waitFor(() =>
        expect(GM_openInTab).toHaveBeenCalledExactlyOnceWith(importTabFor(xboxReview), expect.anything())
      );
      expect(rowStatus()).toEqual(['Importing…']);
    });

    // A site's guides and its reviews take their own turns: the guide page's import (another tab of the same game, as
    // an achievement page's Extra Guides runs it) still running doesn't hold up the review's
    test("should import the review at once while the same site's guide import is still running", async () => {
      openTab();
      setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Grand-Theft-Auto-VI', [xboxGuide]);
      await openReviews(undefined, undefined, { showXboxAchievementsReviews: true });
      const guides = linkImports({
        queue: 'guides:xbox-achievements',
        read: async () => null,
        importFrom: () => new Promise<void>(() => undefined),
        toChanges: () => ({}),
        update: () => undefined,
        logArea: 'import-guides',
        noun: 'guides'
      });
      void guides.importLink(xboxGuide);

      click(find(guideLinkSelectors.importLink, find(`.${styles.extraReviews} ${guideLinkSelectors.row}`)));

      await vi.waitFor(() =>
        expect(GM_openInTab).toHaveBeenCalledExactlyOnceWith(importTabFor(xboxReview), expect.anything())
      );
    });
  });

  test.each([
    {
      fixture: 'gta-vi-official-and-user-review',
      game: 'Grand-Theft-Auto-VI',
      order: ['red news', styles.extraReviews, 'hotthreadlist']
    },
    { fixture: 'g-force-user-review', game: 'GForce', order: [styles.extraReviews, 'hotthreadlist'] }
  ])(
    'should go under the Official Site Review where there is one, else at the top of the side column ($fixture)',
    async ({ fixture, game, order }) => {
      await openReviews(fixture, game, { showXboxAchievementsReviews: true });

      const sections = [...find('.main aside').children].map((section) => section.className);
      expect(order.map((part) => sections.findIndex((className) => className.includes(part)))).toEqual(
        order.map((_, index) => index)
      );
    }
  );

  test('should wait for the side column, which the site fills after the page has loaded', async () => {
    setHtml('@ta-x-test-views/game-reviews/gta-vi-official-and-user-review.html', {
      url: 'https://www.trueachievements.com/game/Grand-Theft-Auto-VI/reviews'
    });
    setSettings({ 'game.extraReviews.showXboxAchievementsReviews': true });
    const aside = find('.main aside');
    const sections = [...aside.children];
    aside.replaceChildren();

    const importing = importReviews();
    await tick();
    aside.append(...sections);
    onTestFinished(await importing);

    expect([...aside.children].map((section) => section.className)).toEqual([
      'red news',
      `${TabbedSectionStyles.tabbedSection} ${styles.extraReviews}`,
      'pink hotthreadlist bw'
    ]);
  });

  test("should unlink the game's page on the site, for its guides too, and take its copied review away exactly", async () => {
    setGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Thor-God-of-Thunder', [xboxGuide]);
    handOverReviewFixture('xbox-achievements-review/gta-6', xboxReview);
    setHtml('@ta-x-test-views/game-reviews/thor-no-reviews.html', {
      url: 'https://www.trueachievements.com/game/Thor-God-of-Thunder/reviews'
    });
    const holder = find('main .game-review-holder').innerHTML;
    setSettings({ 'game.extraReviews.showXboxAchievementsReviews': true });
    onTestFinished(await importReviews());
    expect(copied()).toHaveLength(1);

    click(find(guideLinkSelectors.removeLink, find(`.${styles.extraReviews} ${guideLinkSelectors.row}`)));

    expect(getGuideLinks('gameAchievementsXboxAchievementsGuideUrl', 'Thor-God-of-Thunder')).toEqual([]);
    expect(rowStatus()).toEqual([]);
    expect(copied()).toHaveLength(0);
    expect(find('main .game-review-holder').innerHTML).toBe(holder);
  });

  test('should do nothing on a page without its reviews', async () => {
    neverFinds('main .game-review-holder');

    await openReviews(undefined, undefined, { showXboxAchievementsReviews: true });

    expect(section()).toBeNull();
  });
});
