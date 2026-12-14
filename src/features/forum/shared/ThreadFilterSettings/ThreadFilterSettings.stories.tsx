import { settings } from '@ta-x-storage';
import { settingsTab, withSettings } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ThreadFilterSettings } from './ThreadFilterSettings';

const { forum } = settings;
const { myThreads } = forum;

// The story's own args. Group: given a group's own filter (My Threads' settings), as MyThreadsSettings gives it,
// which shows the filter only while its override is on; off, the forums' own filter as ForumSettings gives it. The
// rest set the settings given, from their controls, put back after the story
interface Args {
  group: boolean;
  override: boolean;
  threadFilter: boolean;
  keywords: string[];
}

// The rows at the top of the settings menu's Forums tab. Its keywords show under it once it's on
const meta = {
  title: 'Forum/ThreadFilterSettings',
  component: ThreadFilterSettings,
  render: (args) =>
    (args as Args).group ? (
      <ThreadFilterSettings
        override={myThreads.overrideForumThreadFilter}
        threadFilter={myThreads.threadFilter}
        keywords={myThreads.threadFilterKeywords}
      />
    ) : (
      <ThreadFilterSettings threadFilter={forum.threadFilter} keywords={forum.threadFilterKeywords} />
    ),
  args: { group: false, override: false, threadFilter: false, keywords: ['walkthrough', 'sale'] },
  decorators: [
    settingsTab('forums'),
    (Story, context) => {
      const args = context.args as Args;
      const filter = args.group
        ? myThreads
        : { threadFilter: forum.threadFilter, threadFilterKeywords: forum.threadFilterKeywords };
      myThreads.overrideForumThreadFilter.value = args.override;
      filter.threadFilter.value = args.threadFilter;
      filter.threadFilterKeywords.value = args.keywords;
      return <Story />;
    }
  ],
  beforeEach: withSettings(
    [forum.threadFilter, false],
    [forum.threadFilterKeywords, []],
    [myThreads.overrideForumThreadFilter, false],
    [myThreads.threadFilter, false],
    [myThreads.threadFilterKeywords, []]
  )
} satisfies Meta;

export default meta;

type Story = StoryObj<Args>;

export const Off: Story = {};

// A group's own filter, before its override is on
export const OverrideOff: Story = { args: { group: true, keywords: ['sale'] } };
