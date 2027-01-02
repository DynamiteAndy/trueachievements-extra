import { settings } from '@ta-x-storage';
import { choice, expandedArg, noControl, settingArgs, SettingsTab, settingToggle } from '@ta-x-storybook';

import type { ComponentType } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { StickyHeaderSettings } from '../../../features/all-pages/sticky-header/StickyHeaderSettings';
import { ForumSettings } from '../../../features/forum/ForumSettings';

const { threadFilter } = settings.forum;
const { overrideForumThreadFilter } = settings.forum.myThreads;
const { enabled: stickyHeader } = settings.allPages.stickyHeader;
const fromArgs = settingArgs({ threadFilter, overrideForumThreadFilter, stickyHeader });

interface Row {
  tab: 'general' | 'forums';
  Settings: ComponentType;
}

// A toggle of each kind, by the text under it, in the settings panel that has it: the forums' thread filter, My
// Threads' override of it (which says what it inherits while off) and the sticky header (which warns while on)
const rows = {
  'No text': { tab: 'forums', Settings: ForumSettings },
  'Text while off': { tab: 'forums', Settings: ForumSettings },
  'Text while on': { tab: 'general', Settings: StickyHeaderSettings }
} satisfies Record<string, Row>;

interface Args {
  row: keyof typeof rows;
  // Each offered with its own row (Storybook leaves out an arg whose control is hidden)
  threadFilter?: boolean;
  overrideForumThreadFilter?: boolean;
  stickyHeader?: boolean;
  expanded: boolean;
}

// In the settings menu, the toggle set from its control as the story renders and put back after it. A click on the
// toggle or its label saves the setting too
const meta = {
  title: 'UI/Settings/CheckboxSetting',
  render: ({ row }) => {
    const { tab, Settings }: Row = rows[row];

    return (
      <SettingsTab tab={tab}>
        <Settings />
      </SettingsTab>
    );
  },
  decorators: [expandedArg, fromArgs.decorator],
  args: {
    row: 'Text while off',
    threadFilter: false,
    overrideForumThreadFilter: false,
    stickyHeader: false,
    expanded: true
  },
  argTypes: {
    row: choice('Page', 'Setting', {
      'No text': 'Hide Threads By Keyword: no text under it',
      'Text while off': 'Override Forum Settings: text while off',
      'Text while on': 'Sticky Header: text while on'
    }),
    threadFilter: settingToggle('Hide Threads By Keyword', { arg: 'row', eq: 'No text' }),
    overrideForumThreadFilter: settingToggle('Override Forum Settings', { arg: 'row', eq: 'Text while off' }),
    stickyHeader: settingToggle('Sticky Header', { arg: 'row', eq: 'Text while on' }),
    expanded: noControl
  },
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheSettingsMenu: Story = {};
