import { settings } from '@ta-x-storage';
import { settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { AllPagesSettings } from './AllPagesSettings';

const { stickyHeader, emojis, giveawayAutoOptIn } = settings.allPages;

// The story's own args: the settings, set from their controls and put back after the story
interface Args {
  stickyHeader: boolean;
  remainStuck: boolean;
  fitMenus: boolean;
  emojis: boolean;
  giveawayAutoOptIn: boolean;
}

const fromArgs = settingArgs({
  stickyHeader: stickyHeader.enabled,
  remainStuck: stickyHeader.remainStuck,
  fitMenus: stickyHeader.fitMenus,
  emojis: emojis,
  giveawayAutoOptIn: giveawayAutoOptIn
});

// The settings menu's General tab. The sticky header's own settings show under it once it's on
const meta = {
  title: 'All Pages/Settings Menu/AllPagesSettings',
  component: AllPagesSettings,
  args: { stickyHeader: false, remainStuck: false, fitMenus: false, emojis: false, giveawayAutoOptIn: false },
  decorators: [settingsTab('general'), fromArgs.decorator],
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllOff: Story = {};
