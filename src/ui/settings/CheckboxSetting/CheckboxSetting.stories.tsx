import { settings } from '@ta-x-storage';
import { SettingsTab, settingsOn, withSettings } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { StickyHeaderSettings } from '../../../features/all-pages/sticky-header/StickyHeaderSettings';
import { ForumSettings } from '../../../features/forum/ForumSettings';

const { threadFilter } = settings.forum;
const { overrideForumThreadFilter } = settings.forum.myThreads;
const { stickyHeader } = settings.allPages;

// The settings menu's Forums tab (ForumSettings): its first row is the forums' thread filter toggle, and My Threads'
// group starts with its override
const meta = {
  title: 'UI/Settings/CheckboxSetting',
  render: () => (
    <SettingsTab tab="forums">
      <ForumSettings />
    </SettingsTab>
  )
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// Both toggles from the controls, set as the story renders and put back after it: the forums' thread filter's row,
// and My Threads' override (its group opened), which says what it inherits while off and has no text while on
export const Off: StoryObj<{ filter: boolean; override: boolean }> = {
  name: 'Toggles',
  render: ({ filter, override }) => {
    threadFilter.value = filter;
    overrideForumThreadFilter.value = override;

    return (
      <SettingsTab tab="forums">
        <ForumSettings />
      </SettingsTab>
    );
  },
  args: { filter: false, override: false },
  beforeEach: withSettings([threadFilter, false], [overrideForumThreadFilter, false]),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'My Threads' }));
  }
};

// The click saves the setting, so the toggle turns on. The checkbox itself takes no pointer events (the site draws the
// switch with its label), so the click is on the row's label, as a user's would be
export const TurnedOn: Story = {
  beforeEach: withSettings([threadFilter, false], [overrideForumThreadFilter, false]),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Hide Threads By Keyword'));
  }
};

// The General tab's sticky header: its toggle warns once it's on, and Fit Menus To Window, shown under it, has text
// whether it's on or off
export const HelperTextWhileOn: Story = {
  render: () => (
    <SettingsTab tab="general">
      <StickyHeaderSettings />
    </SettingsTab>
  ),
  beforeEach: settingsOn(stickyHeader.enabled)
};
