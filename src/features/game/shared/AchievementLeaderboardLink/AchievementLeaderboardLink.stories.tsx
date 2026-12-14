import { siteMarkup } from '@ta-x-storybook';
import achievementsPage from '@ta-x-test-views/game-achievements/gears-of-war-won.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addAchievementLeaderboardLink } from '..';

const markup = siteMarkup(achievementsPage, 'main');

// A game's achievements page as the site lays it out (Gears of War, set to Won, captured for stories and drawn with its
// CSS, `sitePage`), with each achievement's progress bar linked the way the achievements, challenges and DLC pages link
// them. The feature has no stop: its links go with the page's markup
const AchievementsPage = () => {
  useLayoutEffect(() => {
    void addAchievementLeaderboardLink();
  }, []);

  return (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: markup }} />
    </div>
  );
};

// The link takes the site's bar from its feature, so the story starts the feature rather than render it
const meta = {
  title: 'Game/Shared/AchievementLeaderboardLink',
  parameters: { sitePage: achievementsPage },
  render: () => <AchievementsPage />
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// Each bar a link to its achievement's gamers, from tablet width up; narrower, the site's own bar shows instead
export const OnTheAchievementsPage: Story = {};
