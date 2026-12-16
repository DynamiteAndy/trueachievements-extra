import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ChallengesSettings } from './ChallengesSettings';

const challenges = settings.game.challenges;

interface Args {
  expanded: boolean;
  overrideAchievementsIndividualProgress: boolean;
  individualProgress: boolean;
  defaultStatus: boolean;
}

const fromArgs = settingArgs({
  overrideAchievementsIndividualProgress: challenges.overrideAchievementsIndividualProgress,
  individualProgress: challenges.individualProgress,
  defaultStatus: challenges.defaultStatus
});

// In the settings menu's Games tab, with the group opened, its settings set from the controls and put back after.
// Not overridden, the group says it inherits the achievements settings; the override shows its own progress setting,
// and Default Status on its status picker
const meta = {
  title: 'Game/Challenges/ChallengesSettings',
  component: ChallengesSettings,
  decorators: [settingsTab('games'), expandedArg, fromArgs.decorator],
  args: {
    expanded: true,
    overrideAchievementsIndividualProgress: false,
    individualProgress: false,
    defaultStatus: false
  },
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllOff: Story = {};
