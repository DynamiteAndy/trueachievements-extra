import { settings } from '@ta-x-storage';
import { siteMarkup, withSettings } from '@ta-x-storybook';
import achievementsPage from '@ta-x-test-views/game-achievements/gears-of-war-won.html?raw';
import dlcPage from '@ta-x-test-views/game-dlc/gears-of-war-dlc-won.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { applyIndividualProgress, whileOnDlcGroups } from '..';

const setting = settings.game.achievements.individualProgress;

// Gears of War's achievements and DLC pages, each captured for stories set to Won (drawn with its CSS, `sitePage`)
const pages = { achievements: achievementsPage, dlc: dlcPage };

// A game's page set to Won, as the site lays it out, with individual progress started on it the way the achievements
// and DLC pages start it (while the setting is on, on a game with DLC groups), and stopped after. Set to Won, the page
// is read as it is: the other statuses would fetch the full list from the page's own address
const GamePage = ({ page }: { page: keyof typeof pages }) => {
  useLayoutEffect(() => whileOnDlcGroups(setting, applyIndividualProgress), [page]);

  return (
    <div class="main middle" key={page}>
      <main dangerouslySetInnerHTML={{ __html: siteMarkup(pages[page], 'main') }} />
    </div>
  );
};

interface Args {
  on: boolean;
  page: keyof typeof pages;
}

// The controller renders nothing and takes the page's elements from its feature, so the stories start the feature
// rather than render it. The setting and page come from the controls: off, each group header shows the site's own
// totals; on, its stats as won of its totals, on Gears of War's achievements or DLC page
const meta = {
  title: 'Game/Shared/IndividualProgress',
  args: { on: true, page: 'achievements' },
  argTypes: { page: { control: 'inline-radio', options: Object.keys(pages) } },
  beforeEach: ({ args }) => withSettings([setting, args.on])(),
  parameters: { sitePage: ({ page }: Args) => pages[page] },
  render: ({ page }) => <GamePage page={page} />
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnAchievements: Story = {};
