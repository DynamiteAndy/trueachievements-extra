import { settings } from '@ta-x-storage';
import { settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { StickyHeaderSettings } from './StickyHeaderSettings';

const { enabled, remainStuck, fitMenus } = settings.allPages.stickyHeader;

// The story's own args: the settings, set from their controls and put back after the story
interface Args {
  enabled: boolean;
  remainStuck: boolean;
  fitMenus: boolean;
}

const fromArgs = settingArgs({ enabled: enabled, remainStuck: remainStuck, fitMenus: fitMenus });

// The General tab's first rows. On, it shows its helper text and its own two settings under it
const meta = {
  title: 'All Pages/Sticky Header/StickyHeaderSettings',
  component: StickyHeaderSettings,
  args: { enabled: false, remainStuck: false, fitMenus: false },
  decorators: [settingsTab('general'), fromArgs.decorator],
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Off: Story = {};
