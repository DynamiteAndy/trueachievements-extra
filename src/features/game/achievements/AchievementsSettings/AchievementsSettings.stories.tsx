import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { defaultStatusOptions } from '../../shared';

import { AchievementsSettings } from './AchievementsSettings';

const achievements = settings.game.achievements;

interface Args {
  expanded: boolean;
  individualProgress: boolean;
  collapsibleGroups: boolean;
  defaultStatus: boolean;
  defaultStatusValue: string;
}

const fromArgs = settingArgs({
  individualProgress: achievements.individualProgress,
  collapsibleGroups: achievements.collapsibleGroups,
  defaultStatus: achievements.defaultStatus,
  defaultStatusValue: achievements.defaultStatusValue
});

// In the settings menu's Games tab, with the group opened, its settings set from the controls and put back after.
// Default Status on shows its status picker under it
const meta = {
  title: 'Game/Achievements/AchievementsSettings',
  component: AchievementsSettings,
  decorators: [settingsTab('games'), expandedArg, fromArgs.decorator],
  args: {
    expanded: true,
    individualProgress: false,
    collapsibleGroups: false,
    defaultStatus: false,
    defaultStatusValue: 'rdoWonAchievements'
  },
  argTypes: {
    defaultStatusValue: { control: 'select', options: defaultStatusOptions.map(({ value }) => value) }
  },
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllOff: Story = {};
