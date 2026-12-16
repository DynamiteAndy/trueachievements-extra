import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab, withSettings } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { GameForumSettings } from './GameForumSettings';

const forum = settings.game.forum;

interface Args {
  expanded: boolean;
  overrideForumThreadFilter: boolean;
  threadFilter: boolean;
  defaultThread: boolean;
}

const fromArgs = settingArgs({
  overrideForumThreadFilter: forum.overrideForumThreadFilter,
  threadFilter: forum.threadFilter,
  defaultThread: forum.defaultThread
});

// In the settings menu's Games tab, with the group opened, its settings set from the controls and put back after
// (the filter's keywords start empty). Not overridden, the group says it inherits the Forums tab's filter; the
// override shows the game's own filter, and the filter on its keywords; Default Thread Type on shows its picker
const meta = {
  title: 'Game/Forum/GameForumSettings',
  component: GameForumSettings,
  decorators: [settingsTab('games'), expandedArg, fromArgs.decorator],
  args: { expanded: true, overrideForumThreadFilter: false, threadFilter: false, defaultThread: false },
  beforeEach: () => {
    const putBack = fromArgs.beforeEach();
    const putBackKeywords = withSettings([forum.threadFilterKeywords, [] as string[]])();

    return () => {
      putBackKeywords();
      putBack();
    };
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllOff: Story = {};

// A keyword added to the filter's list: typed and added in `play`, so a story of its own
export const FilterWithKeyword: Story = {
  args: { overrideForumThreadFilter: true, threadFilter: true },
  play: async ({ canvas, userEvent }) => {
    // expandedArg opens the group after the first render: wait for it before typing
    await canvas.findByRole('button', { name: 'Forums', expanded: true });
    await userEvent.type(canvas.getByRole('textbox'), 'spoilers');
    await userEvent.click(canvas.getByRole('button', { name: 'Add Keyword' }));
  }
};
