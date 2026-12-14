import { mountDetached } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { settingArgs, siteMarkup } from '@ta-x-storybook';
import gearsOfWarPage from '@ta-x-test-views/game-achievements/gears-of-war-won.html?raw';
import thorPage from '@ta-x-test-views/game-achievements/thor-not-played.html?raw';
import officialReviewOnlyPage from '@ta-x-test-views/game-reviews/official-review-only.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { copiedReviewCounts } from './copied-review-counts';
import { reviewsTabLabel, ReviewsTabCount } from './reviews-tab-count';

const { extraReviews } = settings.game;

// The game's tab bars, each with the count the site gives its Reviews tab
const pages = {
  // Gears of War's achievements page: Reviews a link counting 5
  siteCount: gearsOfWarPage,
  // Adventure Time's Reviews tab: a lone *, its official review and no user reviews
  officialOnly: officialReviewOnlyPage,
  // Thor: God of Thunder's achievements page: no count
  noCount: thorPage
};

// The pages captured for stories, drawn with their CSS (`sitePage`); Adventure Time's isn't yet
const captured: Partial<Record<keyof typeof pages, string>> = { siteCount: gearsOfWarPage, noCount: thorPage };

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

// Each site's copied reviews, set before the count mounts so none is read from storage, and put back after
const setCounts = (): (() => void) => {
  const before = copiedReviewCounts.peek();
  copiedReviewCounts.value = { 'xbox-achievements': 1, 'playstation-trophies': 2, 'gamertag-nation': 1 };

  return () => {
    copiedReviewCounts.value = before;
  };
};

// The page and the sites come from the controls: XboxAchievements has one copied review, PlaystationTrophies two and
// Gamertag Nation one; turning a site off takes its reviews off the count, live. On Gears of War the site's count is
// raised (5 becomes 9); on Adventure Time a lone * is kept for the official review (* becomes 4*); on Thor, which shows
// no count, one of its own is drawn as the site draws one (4)
const meta = {
  title: 'Game/Extra Reviews/ReviewsTabCount',
  parameters: { sitePage: ({ page }: StoryArgs) => captured[page] },
  render: ({ page }: StoryArgs) => <TabBar page={page} />,
  decorators: [fromArgs.decorator],
  beforeEach: [fromArgs.beforeEach, setCounts],
  args: {
    page: 'siteCount',
    showXboxAchievementsReviews: true,
    showPlaystationTrophiesReviews: true,
    showGamertagNationReviews: true
  } as StoryArgs,
  argTypes: { page: { control: 'select', options: Object.keys(pages) } }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnTheReviewsTab: Story = {};
