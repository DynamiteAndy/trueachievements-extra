import { settings } from '@ta-x-storage';
import { choice, expandedArg, noControl, SettingsTab, toggle, withSettings } from '@ta-x-storybook';

import type { Setting } from '@ta-x-storage';
import type { ComponentType } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { StickyHeaderSettings } from '../../../features/all-pages/sticky-header/StickyHeaderSettings';
import { ForumSettings } from '../../../features/forum/ForumSettings';

const { threadFilter } = settings.forum;
const { overrideForumThreadFilter } = settings.forum.myThreads;
const { enabled: stickyHeader } = settings.allPages.stickyHeader;

interface Row {
  tab: 'general' | 'forums';
  Settings: ComponentType;
  setting: Setting<boolean>;
}

// A toggle of each kind, by the text under it, in the settings panel that has it: the forums' thread filter, My
// Threads' override of it (which says what it inherits while off) and the sticky header (which warns while on)
const rows = {
  'No text': { tab: 'forums', Settings: ForumSettings, setting: threadFilter },
  'Text while off': { tab: 'forums', Settings: ForumSettings, setting: overrideForumThreadFilter },
  'Text while on': { tab: 'general', Settings: StickyHeaderSettings, setting: stickyHeader }
} satisfies Record<string, Row>;

interface Args {
  row: keyof typeof rows;
  on: boolean;
  expanded: boolean;
}

// In the settings menu, the toggle set from its control as the story renders and put back after it. A click on the
// toggle or its label saves the setting too
const meta = {
  title: 'UI/Settings/CheckboxSetting',
  render: ({ row, on }) => {
    const { tab, Settings, setting }: Row = rows[row];
    setting.value = on;

    return (
      <SettingsTab tab={tab}>
        <Settings />
      </SettingsTab>
    );
  },
  decorators: [expandedArg],
  args: { row: 'Text while off', on: false, expanded: true },
  argTypes: {
    row: choice('Page', 'Setting', {
      'No text': 'Hide Threads By Keyword: no text under it',
      'Text while off': 'Override Forum Settings: text while off',
      'Text while on': 'Sticky Header: text while on'
    }),
    on: toggle('Settings', 'Turned on'),
    expanded: noControl
  },
  beforeEach: withSettings([threadFilter, false], [overrideForumThreadFilter, false], [stickyHeader, false])
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheSettingsMenu: Story = {};
