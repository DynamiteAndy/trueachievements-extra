import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { GameCollectionSettings } from './GameCollectionSettings';

interface Args {
  expanded: boolean;
  removeGames: boolean;
}

const fromArgs = settingArgs({ removeGames: settings.gamer.gameCollection.removeGames });

// In the settings menu's Gamer tab. Its setting is set from the control and put back after; on, it shows its helper
// text. Expanded opens or closes its group, by clicking the header as a user would
const meta = {
  title: 'Gamer/GameCollection/GameCollectionSettings',
  component: GameCollectionSettings,
  args: { expanded: true, removeGames: false },
  decorators: [settingsTab('gamer'), fromArgs.decorator, expandedArg],
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};

export const On: Story = { args: { removeGames: true } };
