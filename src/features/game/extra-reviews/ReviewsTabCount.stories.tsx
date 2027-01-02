import { mountDetached } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { choice, eachRun, ownReviewPages, reviewPages, settingToggle, settingArgs, siteMarkup } from '@ta-x-storybook';
import gearsOfWarPage from '@ta-x-test-views/game-achievements/gears-of-war-won.html?raw';
import thorPage from '@ta-x-test-views/game-achievements/thor-not-played.html?raw';
import adventureTimePage from '@ta-x-test-views/game-reviews/adventure-time-official-review-only.html?raw';
import gtaViPage from '@ta-x-test-views/game-reviews/gta-vi-official-and-user-review.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { copiedReviewCount, copiedReviewCounts } from './copied-review-counts';
import { reviewsTabLabel, ReviewsTabCount } from './reviews-tab-count';

const { extraReviews } = settings.game;

// The games' tab bars, each with the count the site gives its Reviews tab, drawn with their captured CSS (`sitePage`),
// and the count the game's own reviews on the guide sites (`ownReviewPages`) make it
const pages = {
  // Gears of War's achievements page: Reviews a link counting 5, which becomes 9
  gearsOfWar: gearsOfWarPage,
  // GTA VI's Reviews tab: 1*, its official review and one user review, which becomes 4*
  gta6: gtaViPage,
  // Adventure Time's Reviews tab: a lone *, its official review and no user reviews, which becomes 2*
  adventureTime: adventureTimePage,
  // Thor: God of Thunder's achievements page: no count, so one of ours is drawn as the site draws one, 1
  thor: thorPage
} satisfies Partial<Record<keyof typeof ownReviewPages, string>>;

interface StoryArgs {
  page: keyof typeof pages;
  showXboxAchievementsReviews: boolean;
  showPlaystationTrophiesReviews: boolean;
  showGamertagNationReviews: boolean;
}

const fromArgs = settingArgs({
  showXboxAchievementsReviews: extraReviews.showXboxAchievementsReviews,
  showPlaystationTrophiesReviews: extraReviews.showPlaystationTrophiesReviews,
  showGamertagNationReviews: extraReviews.showGamertagNationReviews
});

// The tab bar with the count mounted on its Reviews tab, as countCopiedReviews mounts it. Remounted when the page changes
const TabBar = ({ page }: Pick<StoryArgs, 'page'>) => {
  const main = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const tabs = main.current?.querySelector('#divTabs');
    const label = tabs && reviewsTabLabel(tabs);

    return label ? mountDetached(<ReviewsTabCount label={label} />).unmount : undefined;
  }, [page]);

  return <div ref={main} class="main middle" dangerouslySetInnerHTML={{ __html: siteMarkup(pages[page]) }} />;
};

// The reviews copied from each site's page for the game, set before the count mounts so none is read from storage, and
// put back after
const setCounts = (page: StoryArgs['page']): (() => void) => {
  const before = copiedReviewCounts.peek();
  const own = ownReviewPages[page].map((key) => reviewPages[key]);
  copiedReviewCounts.value = Object.fromEntries(own.map(({ site, link }) => [site.id, copiedReviewCount([link])]));

  return () => {
    copiedReviewCounts.value = before;
  };
};

// Each game with every review it has on the guide sites copied; turning a site off takes its reviews off the count, live
const meta = {
  title: 'Game/Extra Reviews/ReviewsTabCount',
  parameters: { sitePage: ({ page }: StoryArgs) => pages[page] },
  render: ({ page }: StoryArgs) => <TabBar page={page} />,
  decorators: [fromArgs.decorator],
  beforeEach: [fromArgs.beforeEach, eachRun(({ args }) => setCounts(args.page))],
  args: {
    page: 'gearsOfWar',
    showXboxAchievementsReviews: true,
    showPlaystationTrophiesReviews: true,
    showGamertagNationReviews: true
  } as StoryArgs,
  argTypes: {
    page: choice('Page', 'Page', {
      gearsOfWar: 'Gears of War: the site counts 5; 1 more on XboxAchievements, 3 on Gamertag Nation',
      gta6: 'Grand Theft Auto VI: the site counts 1*, * its official review; 1 more on each guide site',
      adventureTime: 'Adventure Time: the site shows only *; 1 on XboxAchievements, 1 on PlaystationTrophies',
      thor: 'Thor: God of Thunder: the site shows no count; 1 on XboxAchievements'
    }),
    showXboxAchievementsReviews: settingToggle('Show XboxAchievements.com Reviews'),
    showGamertagNationReviews: settingToggle('Show GamertagNation.com Reviews'),
    showPlaystationTrophiesReviews: settingToggle('Show PlaystationTrophies.org Reviews')
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnTheReviewsTab: Story = {};
