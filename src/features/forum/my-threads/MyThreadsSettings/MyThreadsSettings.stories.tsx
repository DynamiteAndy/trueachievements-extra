import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { MyThreadsSettings } from './MyThreadsSettings';

const { overrideForumThreadFilter, threadFilter, threadFilterKeywords } = settings.forum.myThreads;

// The story's own args: the settings, set from their controls and put back after the story. Its own filter shows
// only while it overrides the forums' one
interface Args {
  expanded: boolean;
  override: boolean;
  threadFilter: boolean;
  keywords: string[];
}

const fromArgs = settingArgs({
  override: overrideForumThreadFilter,
  threadFilter: threadFilter,
  keywords: threadFilterKeywords
});

// In the settings menu's Forums tab. Expanded opens or closes its group, by clicking the header as a user would
const meta = {
  title: 'Forum/My Threads/MyThreadsSettings',
  component: MyThreadsSettings,
  args: { expanded: true, override: false, threadFilter: false, keywords: ['sale'] },
  decorators: [settingsTab('forums'), fromArgs.decorator, expandedArg],
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// Inheriting the forums' filter
export const NotOverridden: Story = {};
