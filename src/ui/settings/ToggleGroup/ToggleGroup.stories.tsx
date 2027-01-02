import { settings } from '@ta-x-storage';
import { expandedArg, noControl, settingArgs, settingsTab, settingToggle } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { DlcSettings } from '../../../features/game/dlc/DlcSettings';

const { overrideAchievementsPageSettings, defaultStatus } = settings.game.dlc;
const fromArgs = settingArgs({ overrideAchievementsPageSettings, defaultStatus });

interface Args {
  overrideAchievementsPageSettings: boolean;
  // Offered while the override shows it (Storybook leaves out an arg whose control is hidden)
  defaultStatus?: boolean;
  expanded: boolean;
}

// A group in a group: the DLC pages' override in the settings menu's Games tab shows their own settings while it's on,
// Default Status among them, which shows its dropdown while it's on
const meta = {
  title: 'UI/Settings/ToggleGroup',
  render: () => <DlcSettings />,
  decorators: [settingsTab('games'), expandedArg, fromArgs.decorator],
  args: { overrideAchievementsPageSettings: true, defaultStatus: true, expanded: true },
  argTypes: {
    overrideAchievementsPageSettings: settingToggle('Override Achievement Settings'),
    defaultStatus: settingToggle('Default Status', { arg: 'overrideAchievementsPageSettings', eq: true }),
    expanded: noControl
  },
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheSettingsMenu: Story = {};
