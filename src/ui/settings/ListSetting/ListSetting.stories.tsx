import { settings } from '@ta-x-storage';
import { settingsTab, withSettings } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ForumSettings } from '../../../features/forum/ForumSettings';

const { threadFilter, threadFilterKeywords } = settings.forum;

// The forums' thread filter on, with these keywords
const keywords = (values: string[]) =>
  withSettings(
    [threadFilter, true],
    [threadFilterKeywords, values],
    [settings.forum.myThreads.overrideForumThreadFilter, false]
  );

// The forums' thread filter keywords in the settings menu's Forums tab (ForumSettings), under their Hide Threads By
// Keyword toggle
const meta = {
  title: 'UI/Settings/ListSetting',
  decorators: [settingsTab('forums')],
  render: () => <ForumSettings />
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// The keywords from the controls (an empty list for none), set as the story renders; put back after it
export const WithValues: StoryObj<{ values: string[] }> = {
  render: ({ values }) => {
    threadFilterKeywords.value = values;

    return <ForumSettings />;
  },
  args: { values: ['xbox', 'free', 'giveaway'] },
  beforeEach: keywords([])
};

// Typed, not yet added
export const Typing: Story = {
  beforeEach: keywords(['xbox']),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Keywords' }), 'free');
  }
};

// Added with the button: the field empties and the value joins the list
export const Added: Story = {
  beforeEach: keywords(['xbox']),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Keywords' }), 'free');
    await userEvent.click(canvas.getByRole('button', { name: 'Add Keyword' }));
  }
};

// A value already in the list isn't added twice
export const AddedTwice: Story = {
  beforeEach: keywords(['xbox']),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Keywords' }), 'xbox{Enter}');
  }
};

// Removed: the focus moves to the Remove now in its place
export const Removed: Story = {
  beforeEach: keywords(['xbox', 'free', 'giveaway']),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove free' }));
  }
};
