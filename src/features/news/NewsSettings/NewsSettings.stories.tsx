import { expandedArg, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { NewsSettings } from './NewsSettings';

interface Args {
  expanded: boolean;
}

// The settings menu's News tab. Expanded opens or closes its one group, by clicking its header as a user would; the
// group's own states are SalesSettings' stories
const meta = {
  title: 'News/NewsSettings',
  component: NewsSettings,
  args: { expanded: false },
  decorators: [settingsTab('news'), expandedArg]
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
