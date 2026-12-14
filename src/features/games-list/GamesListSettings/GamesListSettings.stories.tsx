import { settings } from '@ta-x-storage';
import { settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { GamesListSettings } from './GamesListSettings';

const gamesList = settings.gamesList;

interface Args {
  addHighlightGamesNotInCollectionButton: boolean;
}

const fromArgs = settingArgs({
  addHighlightGamesNotInCollectionButton: gamesList.addHighlightGamesNotInCollectionButton
});

// At the top of the settings menu's Games tab: a row of its own, in no group. Its setting is set from the control and
// put back after
const meta = {
  title: 'Games List/GamesListSettings',
  component: GamesListSettings,
  decorators: [settingsTab('games'), fromArgs.decorator],
  args: { addHighlightGamesNotInCollectionButton: false },
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};
