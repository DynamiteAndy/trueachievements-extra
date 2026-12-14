import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ExtraReviewsSettings } from './ExtraReviewsSettings';

const extraReviews = settings.game.extraReviews;

interface Args {
  expanded: boolean;
  showXboxAchievementsReviews: boolean;
  showPlaystationTrophiesReviews: boolean;
  showGamertagNationReviews: boolean;
}

const fromArgs = settingArgs({
  showXboxAchievementsReviews: extraReviews.showXboxAchievementsReviews,
  showPlaystationTrophiesReviews: extraReviews.showPlaystationTrophiesReviews,
  showGamertagNationReviews: extraReviews.showGamertagNationReviews
});

// In the settings menu's Games tab, with the group opened, its sites turned on and off from the controls and put back
// after. The note above them, on how every site's reviews are read, shows whichever are on
const meta = {
  title: 'Game/Extra Reviews/ExtraReviewsSettings',
  component: ExtraReviewsSettings,
  decorators: [settingsTab('games'), expandedArg, fromArgs.decorator],
  args: {
    expanded: true,
    showXboxAchievementsReviews: false,
    showPlaystationTrophiesReviews: false,
    showGamertagNationReviews: false
  },
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllOff: Story = {};

export const AllOn: Story = {
  args: { showXboxAchievementsReviews: true, showPlaystationTrophiesReviews: true, showGamertagNationReviews: true }
};
