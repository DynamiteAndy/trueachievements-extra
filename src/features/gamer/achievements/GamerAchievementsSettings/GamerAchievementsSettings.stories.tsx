import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { GamerAchievementsSettings } from './GamerAchievementsSettings';

interface Args {
  expanded: boolean;
  addGroupByGameButton: boolean;
}

const fromArgs = settingArgs({ addGroupByGameButton: settings.gamer.achievements.addGroupByGameButton });

// In the settings menu's Gamer tab. Its setting is set from the control and put back after; Expanded opens or closes
// its group, by clicking the header as a user would
const meta = {
  title: 'Gamer/Achievements/GamerAchievementsSettings',
  component: GamerAchievementsSettings,
  args: { expanded: true, addGroupByGameButton: false },
  decorators: [settingsTab('gamer'), fromArgs.decorator, expandedArg],
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};

export const On: Story = { args: { addGroupByGameButton: true } };
