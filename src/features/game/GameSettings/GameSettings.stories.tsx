import { expandedArg, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { GameSettings } from './GameSettings';

// In the settings menu's Games tab: a game's pages' groups, each opened or closed from the Expanded control
const meta = {
  title: 'Game/GameSettings',
  component: GameSettings,
  decorators: [settingsTab('games'), expandedArg],
  args: { expanded: false }
} satisfies Meta<{ expanded: boolean }>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
