import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ManageWalkthroughSettings, statusOptions } from './ManageWalkthroughSettings';

const { clickableTableLinks, addMissingButtons, autoSelectFirst, defaultStatus, defaultStatusValue } =
  settings.staff.walkthrough.manageWalkthrough;

const fromArgs = settingArgs({
  clickableTableLinks,
  addMissingButtons,
  autoSelectFirst,
  defaultStatus,
  defaultStatusValue
});

interface Args {
  expanded: boolean;
  clickableTableLinks: boolean;
  addMissingButtons: boolean;
  autoSelectFirst: boolean;
  defaultStatus: boolean;
  defaultStatusValue: string;
}

// In the settings menu's Staff tab, with the group opened, and its settings set from their controls and put back after the story. Default Status on shows its value's
// dropdown, and Auto Select First's helper text says it runs after it
const meta = {
  title: 'Staff/Walkthrough/Manage Walkthrough/ManageWalkthroughSettings',
  component: ManageWalkthroughSettings,
  args: {
    expanded: true,
    clickableTableLinks: false,
    addMissingButtons: false,
    autoSelectFirst: false,
    defaultStatus: false,
    defaultStatusValue: 'In progress'
  },
  argTypes: {
    defaultStatusValue: {
      control: { type: 'select', labels: Object.fromEntries(statusOptions.map(({ value, text }) => [value, text])) },
      options: statusOptions.map(({ value }) => value)
    }
  },
  decorators: [settingsTab('staff'), expandedArg, fromArgs.decorator],
  beforeEach: fromArgs.beforeEach
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllOff: Story = {};
