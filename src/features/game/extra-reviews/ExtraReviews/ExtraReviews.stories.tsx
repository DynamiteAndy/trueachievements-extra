import { callAll } from '@ta-x-lib';
import { mount } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import {
  addressWhileHandling,
  choice,
  drawn,
  eachRun,
  fakeImportTabs,
  importsPage,
  linkedPages,
  linkedPagesName,
  missingReviewPages,
  openField,
  ownReviewPages,
  type ReviewPage,
  reviewPages,
  sectionActions,
  selectedTab,
  selectTab,
  settingArgs,
  settingToggle,
  siteMarkup,
  whatsDone,
  withSiteRulesOf
} from '@ta-x-storybook';
import adventureTimePage from '@ta-x-test-views/game-reviews/adventure-time-official-review-only.html?raw';
import ageOfEmpiresPage from '@ta-x-test-views/game-reviews/age-of-empires-2-user-review.html?raw';
import asdivineDiosPage from '@ta-x-test-views/game-reviews/asdivine-dios-no-reviews.html?raw';
import gForcePage from '@ta-x-test-views/game-reviews/g-force-user-review.html?raw';
import gearsOfWarPage from '@ta-x-test-views/game-reviews/gears-of-war-user-reviews.html?raw';
import gtaVPage from '@ta-x-test-views/game-reviews/grand-theft-auto-v-no-reviews.html?raw';
import gtaViPage from '@ta-x-test-views/game-reviews/gta-vi-official-and-user-review.html?raw';
import legoPiratesPage from '@ta-x-test-views/game-reviews/lego-pirates-user-reviews.html?raw';
import raymanPage from '@ta-x-test-views/game-reviews/rayman-legends-retold-newer-official-review-only.html?raw';
import thorPage from '@ta-x-test-views/game-reviews/thor-no-reviews.html?raw';
import tunicPage from '@ta-x-test-views/game-reviews/tunic-user-reviews.html?raw';
import vivaPinataPage from '@ta-x-test-views/game-reviews/viva-pinata-user-reviews.html?raw';
import { AskLoaderStyles } from '@ta-x-ui';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { pageKey, setGuideLinks, type ReviewSiteId } from '../../shared';
import { handOverImportedReview, importedReviews } from '../imported-reviews';
import { readOfficialReview } from '../OfficialReview';
import { reviewSites } from '../review-sites';
import styles from '../styles';

import type { ReviewLink } from '../review-site-links';

import { ExtraReviews } from './ExtraReviews';

const { extraReviews } = settings.game;
const extraReviewsClass = styles.extraReviews;

// The Reviews tabs, each with its game's name as its address has it, which the section reads when a link is added or
// removed. Each game's own review pages on the guide sites are `ownReviewPages`, by the same names
const pages = {
  // GTA VI's: the site's official review (its side column's Official Site Review) and a user review; a staff review on
  // XboxAchievements and PlaystationTrophies, and players' reviews on Gamertag Nation
  gta6: { html: gtaViPage, game: 'Grand-Theft-Auto-VI' },
  // Adventure Time's: an older official review, shown in full in the main column with no Official Site Review beside
  // it; an old staff review (no score box) on XboxAchievements and PlaystationTrophies, rated on Gamertag Nation with
  // no reviews
  adventureTime: { html: adventureTimePage, game: 'Adventure-Time-Explore-the-Dungeon-Because-IDK' },
  // Rayman Legends Retold's: a newer official review (a Summary and a ring that isn't full), likewise only in the main
  // column; a new staff review on XboxAchievements and PlaystationTrophies, and nobody has rated it on Gamertag Nation
  rayman: { html: raymanPage, game: 'Rayman-Legends-Retold' },
  // Gears of War's: players' reviews and no official one; a staff review on XboxAchievements and several players' on
  // Gamertag Nation, paged one at a time with their votes and comments; none on PlaystationTrophies (it isn't on
  // PlayStation), so its tab asks for a page
  gearsOfWar: { html: gearsOfWarPage, game: 'Gears-of-War' },
  // Thor's: no review of any kind, only the site's notice, so a copied review makes the site's review list above it: an
  // old staff review on XboxAchievements, none on PlaystationTrophies, and rated on Gamertag Nation with no reviews
  thor: { html: thorPage, game: 'Thor-God-of-Thunder' },
  // LEGO Pirates', GTA V's and Viva Piñata's: an old staff review on XboxAchievements whose scores are pictures in its
  // text, none on PlaystationTrophies. LEGO Pirates and Viva Piñata have players' reviews and GTA V only the site's
  // notice; on Gamertag Nation, no one has reviewed LEGO Pirates, one player GTA V and two Viva Piñata
  legoPirates: { html: legoPiratesPage, game: 'LEGO-Pirates-of-the-Caribbean' },
  gtaV: { html: gtaVPage, game: 'Grand-Theft-Auto-V' },
  vivaPinata: { html: vivaPinataPage, game: 'Viva-Pinata' },
  // Age of Empires II's, G-Force's, TUNIC's and Asdivine Dios's: no staff review anywhere, only players' ratings on
  // Gamertag Nation. Asdivine Dios's own tab has the site's notice, asking the gamer to write the first
  ageOfEmpires: { html: ageOfEmpiresPage, game: 'Age-of-Empires-II-Definitive-Edition' },
  gForce: { html: gForcePage, game: 'GForce' },
  tunic: { html: tunicPage, game: 'Tunic' },
  asdivineDios: { html: asdivineDiosPage, game: 'Asdivine-Dios' }
} satisfies Record<keyof typeof ownReviewPages, { html: string; game: string }>;

// Each page's captured CSS. GTA VI's lacks the site's rules for a text box, which adding a page uses: added from Thor's
const sitePages = Object.fromEntries(
  Object.entries(pages).map(([page, { html }]) => [
    page,
    html === gtaViPage ? withSiteRulesOf(html, thorPage, /\binput\b/) : html
  ])
);

// What's done in the selected tab: what any guide site section offers, and the scores' text
const actions = {
  ...sectionActions,
  subScoreOpened: 'Its first sub-score opened, for what the review says about it (where it has any)'
} as const;

type Action = keyof typeof actions;

interface StoryArgs {
  page: keyof typeof pages;
  showXboxAchievementsReviews: boolean;
  showPlaystationTrophiesReviews: boolean;
  showGamertagNationReviews: boolean;
  // The site whose tab is selected (the first one shown, when it's off), which `action` is done in
  tab: ReviewSiteId;
  // The game's own review pages, as each guide site has them live. A page is imported as it's linked, so one is linked
  // without its review only when that import failed, or what it kept is gone
  linked: 'none' | 'linked' | 'imported';
  action: Action;
}

type LinkArgs = Pick<StoryArgs, 'page' | 'tab' | 'linked' | 'action'>;

// The pages linked once the action's set up: the selected tab's none while its page is imported
const linkedFor = ({ page, tab, linked, action }: LinkArgs): ReviewPage[] => {
  const own: ReviewPage[] = linked === 'none' ? [] : ownReviewPages[page];

  return importsPage(action) ? own.filter((key) => reviewPages[key].site.id !== tab) : own;
};

// The page an import in the selected tab links: the game's own on that site, or where the site has no review of it, the
// address it would have, which says so
const importedPage = ({ page, tab }: Pick<StoryArgs, 'page' | 'tab'>): ReviewPage | undefined =>
  [...ownReviewPages[page], ...(missingReviewPages[page] ?? [])].find((key) => reviewPages[key].site.id === tab);

const fromArgs = settingArgs({
  showXboxAchievementsReviews: extraReviews.showXboxAchievementsReviews,
  showPlaystationTrophiesReviews: extraReviews.showPlaystationTrophiesReviews,
  showGamertagNationReviews: extraReviews.showGamertagNationReviews
});

// Each site's linked review pages, as importReviews reads them before the section mounts
const linksOf = (linked: ReviewPage[], imported: boolean) =>
  Object.fromEntries(
    reviewSites.map(({ id }) => [
      id,
      linked
        .map((key) => reviewPages[key])
        .flatMap(({ site, link }) => (site.id === id ? [imported ? link : { ...link, review: null }] : []))
    ])
  ) as Record<ReviewSiteId, ReviewLink[]>;

const section = () => document.querySelector(`.${extraReviewsClass}`);

const doAction = async ({ page, tab, action }: LinkArgs, stopped: () => boolean) => {
  const panel = await selectTab(section, reviewSites.find(({ id }) => id === tab)?.label, stopped);

  if (action === 'subScoreOpened') {
    (await drawn(() => panel?.querySelector<HTMLElement>(`.${styles.scoreBarName}`), stopped))?.click();
  } else if (action === 'fieldOpened') {
    await openField(panel, stopped);
  } else if (importsPage(action)) {
    const imported = importedPage({ page, tab });
    const field = await drawn(() => panel?.querySelector<HTMLInputElement>('input[type="text"]'), stopped);
    if (field && imported) {
      field.value = reviewPages[imported].link.url;
      field
        .closest(`.${AskLoaderStyles.askLoaderAsk}`)
        ?.querySelector<HTMLInputElement>('input[type="submit"]')
        ?.click();
    }
  }
};

// The Reviews tab as the site serves it, with the section mounted where importReviews mounts it (under the Official
// Site Review, else given the main column's official review to draw while a review is copied) and each site's
// review copied into the main column, then the action done. Remounted when a control changes
const ReviewsTab = ({ page, tab, linked, action }: LinkArgs) => {
  const main = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const holder = main.current?.querySelector<HTMLElement>('.game-review-holder');
    const aside = main.current?.querySelector('aside');
    if (!holder || !aside) {
      return undefined;
    }

    let stopped = false;
    const officialReview = [...aside.querySelectorAll(':scope > section')].find((section) =>
      section.querySelector('.review-score')
    );
    const root = mount(
      <ExtraReviews
        sites={reviewSites}
        initialLinks={linksOf(linkedFor({ page, tab, linked, action }), linked === 'imported')}
        holder={holder}
        officialReview={officialReview ? undefined : readOfficialReview(holder)}
      />,
      aside,
      officialReview ? officialReview.nextSibling : aside.firstChild
    );
    void doAction({ page, tab, linked, action }, () => stopped);

    return () => {
      stopped = true;
      root.unmount();
    };
  }, [page, tab, linked, action]);

  return <div ref={main} class="main middle" dangerouslySetInnerHTML={{ __html: siteMarkup(pages[page].html) }} />;
};

// The game's address while the story's clicks are handled, and the review tab an import opens (never answering while
// a page is added with `importing`), with the links added and the reviews read put back after. The captured
// pages' reviews are cleared first too: IndexedDB outlives a reload, which runs no story's put back
const setUp = async ({ page, action }: StoryArgs): Promise<() => void> => {
  const { game } = pages[page];
  const forgetReviews = () =>
    Promise.all(Object.values(reviewPages).map(({ link }) => importedReviews.delete(pageKey(link.url))));
  await forgetReviews();

  const putAddressBack = addressWhileHandling(`/game/${game}/reviews`);
  const putTabsBack = fakeImportTabs((url) => {
    const read = Object.values(reviewPages).find(({ link }) => pageKey(link.url) === pageKey(url));

    if (action === 'importing') {
      return undefined;
    }
    if (action === 'importFailed') {
      return 'closes';
    }

    return read?.link.review ? () => handOverImportedReview(url, read.link.review!) : undefined;
  });

  return () =>
    callAll([
      putTabsBack,
      putAddressBack,
      () => reviewSites.forEach(({ setting }) => setGuideLinks(setting, game, [])),
      () => void forgetReviews()
    ]);
};

// The whole section, its parts' states included (ReviewVerdict, ReviewScore, ScoreBars, OfficialReview and the copied
// ReviewPost have no story of their own). On GTA VI with every site's review read, XboxAchievements' staff review is
// copied above the site's own, its verdict, ring and sub-scores beside it; Gamertag Nation's tab has the players'
// average, their ratings breakdown and their reviews one at a time. Adventure Time's own are old staff reviews (no
// verdict or sub-scores, the community's ring beside the staff's), and rated on Gamertag Nation but reviewed by no one;
// nobody has rated Rayman Legends Retold there, and the tab says so. On both, whose official review is only in the main
// column, the full review is hidden while one's copied and the section draws the Official Site Review above itself:
// Adventure Time's older, with no ring, Rayman's newer, with one. Gears of War's several players' reviews are paged
// through. Importing a PlaystationTrophies page for Gears of War or Thor finds no review there. Each site turned on
// shows its tab, live
const meta = {
  title: 'Game/Extra Reviews/ExtraReviews',
  parameters: { sitePage: ({ page }: StoryArgs) => sitePages[page] },
  render: ({ page, tab, linked, action }: StoryArgs) => (
    <ReviewsTab page={page} tab={tab} linked={linked} action={action} />
  ),
  decorators: [fromArgs.decorator],
  beforeEach: [fromArgs.beforeEach, eachRun(({ args }) => setUp(args))],
  args: {
    page: 'gta6',
    showXboxAchievementsReviews: true,
    showPlaystationTrophiesReviews: true,
    showGamertagNationReviews: true,
    tab: 'xbox-achievements',
    linked: 'imported',
    action: 'nothing'
  } as StoryArgs,
  argTypes: {
    page: choice('Page', 'Page', {
      gta6: "Grand Theft Auto VI: an official review and a player's; a review on every guide site",
      gearsOfWar: "Gears of War: players' reviews only; none on PlaystationTrophies",
      adventureTime: 'Adventure Time: an older official review only; old staff reviews, with no score box',
      rayman: 'Rayman Legends Retold: a newer official review only; new staff reviews, unrated on Gamertag Nation',
      thor: 'Thor: God of Thunder: no reviews; an old staff review on XboxAchievements only',
      legoPirates:
        "LEGO Pirates of the Caribbean: players' reviews only; an old staff review with its scores as pictures",
      gtaV: "Grand Theft Auto V: no reviews; an old staff review with full marks, and one player's on Gamertag Nation",
      vivaPinata: "Viva Piñata: players' reviews only; an old staff review, and two players' on Gamertag Nation",
      ageOfEmpires: "Age of Empires II: one player's review; elsewhere only rated, on Gamertag Nation",
      gForce: "G-Force: one player's long review; elsewhere only rated, poorly, on Gamertag Nation",
      tunic: "TUNIC: players' reviews only; elsewhere only rated, on Gamertag Nation",
      asdivineDios: 'Asdivine Dios: no reviews, asking for the first; elsewhere only rated, on Gamertag Nation'
    }),
    showXboxAchievementsReviews: settingToggle('Show XboxAchievements.com Reviews'),
    showPlaystationTrophiesReviews: settingToggle('Show PlaystationTrophies.org Reviews'),
    showGamertagNationReviews: settingToggle('Show GamertagNation.com Reviews'),
    linked: choice('State', linkedPagesName, {
      none: linkedPages.none,
      linked: linkedPages.linked,
      imported: linkedPages.imported
    }),
    tab: choice('State', selectedTab, Object.fromEntries(reviewSites.map(({ id, label }) => [id, label]))),
    action: choice('State', whatsDone, actions)
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnTheReviewsTab: Story = {};
