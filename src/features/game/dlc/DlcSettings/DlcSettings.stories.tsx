import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { DlcSettings } from './DlcSettings';

const dlc = settings.game.dlc;

interface Args {
  expanded: boolean;
  overrideAchievementsPageSettings: boolean;
  individualProgress: boolean;
  collapsibleGroups: boolean;
  defaultStatus: boolean;
}

const fromArgs = settingArgs({
  overrideAchievementsPageSettings: dlc.overrideAchievementsPageSettings,
  individualProgress: dlc.individualProgress,
  collapsibleGroups: dlc.collapsibleGroups,
  defaultStatus: dlc.defaultStatus
});

// In the settings menu's Games tab, with the group opened, its settings set from the controls and put back after.
// Not overridden, the group says it inherits the achievements settings (Default Status's picker shows only with the
// override); the override shows the page's own settings under it
const meta = {
  title: 'Game/DLC/DlcSettings',
  component: DlcSettings,
  decorators: [settingsTab('games'), expandedArg, fromArgs.decorator],
  args: {
    expanded: true,
    overrideAchievementsPageSettings: false,
    individualProgress: false,
    collapsibleGroups: false,
    defaultStatus: false
  },
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NotOverridden: Story = {};
