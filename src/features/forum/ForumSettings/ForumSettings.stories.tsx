import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ForumSettings } from './ForumSettings';

const { threadFilter, threadFilterKeywords, myThreads, viewThread } = settings.forum;

// The story's own args: the settings, set from their controls and put back after the story. The forums' keywords
// show under its filter once it's on; the groups' settings show once their group is opened
interface Args {
  expanded: boolean;
  threadFilter: boolean;
  keywords: string[];
  myThreadsOverride: boolean;
  myThreadsFilter: boolean;
  myThreadsKeywords: string[];
  showOwnerProgress: boolean;
}

const fromArgs = settingArgs({
  threadFilter: threadFilter,
  keywords: threadFilterKeywords,
  myThreadsOverride: myThreads.overrideForumThreadFilter,
  myThreadsFilter: myThreads.threadFilter,
  myThreadsKeywords: myThreads.threadFilterKeywords,
  showOwnerProgress: viewThread.showOwnerProgress
});

// The settings menu's Forums tab. Expanded opens or closes both groups, by clicking their headers as a user would
const meta = {
  title: 'Forum/ForumSettings',
  component: ForumSettings,
  args: {
    expanded: false,
    threadFilter: false,
    keywords: ['walkthrough', 'sale'],
    myThreadsOverride: false,
    myThreadsFilter: false,
    myThreadsKeywords: ['sale'],
    showOwnerProgress: false
  },
  decorators: [settingsTab('forums'), fromArgs.decorator, expandedArg],
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllOff: Story = {};
