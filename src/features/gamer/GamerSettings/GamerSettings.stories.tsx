import { expandedArg, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { GamerSettings } from './GamerSettings';

interface Args {
  expanded: boolean;
}

// The settings menu's Gamer tab. Expanded opens or closes its groups, by clicking their headers as a user would; the
// groups' own states are GamerAchievementsSettings' and GameCollectionSettings' stories
const meta = {
  title: 'Gamer/GamerSettings',
  component: GamerSettings,
  args: { expanded: false },
  decorators: [settingsTab('gamer'), expandedArg]
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
