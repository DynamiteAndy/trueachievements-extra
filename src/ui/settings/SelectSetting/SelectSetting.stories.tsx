import { settings } from '@ta-x-storage';
import { choice, expandedArg, noControl, SettingsTab, withSettings } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { SalesSettings } from '../../../features/news/sales/SalesSettings';
import {
  ManageWalkthroughSettings,
  statusOptions
} from '../../../features/staff/walkthrough/manage-walkthrough/ManageWalkthroughSettings';

const { sales } = settings.news;
const { manageWalkthrough } = settings.staff.walkthrough;

interface Args {
  setting: 'sortBy' | 'defaultStatus';
  // Each setting's choice, offered with it (Storybook leaves out an arg whose control is hidden)
  sortBy?: string;
  defaultStatus?: string;
  expanded: boolean;
}

// The sale articles' Sort by in the settings menu's News tab (SalesSettings), its label beside it: a list setting, whose
// option's value, split on its commas, is the list. A column that doesn't sort on every table brings the panel's
// warning. And the manage walkthrough page's status filter in the Staff tab (ManageWalkthroughSettings), a string
// setting under its toggle, named for a screen reader only. A choice made in the dropdown saves the setting too
const meta = {
  title: 'UI/Settings/SelectSetting',
  render: ({ setting, sortBy = 'product,game', defaultStatus = 'In progress' }) => {
    sales.autoSortByValue.value = sortBy.split(',');
    manageWalkthrough.defaultStatusValue.value = defaultStatus;

    return setting === 'sortBy' ? (
      <SettingsTab tab="news">
        <SalesSettings />
      </SettingsTab>
    ) : (
      <SettingsTab tab="staff">
        <ManageWalkthroughSettings />
      </SettingsTab>
    );
  },
  decorators: [expandedArg],
  args: { setting: 'sortBy', sortBy: 'product,game', defaultStatus: 'In progress', expanded: true },
  argTypes: {
    setting: choice('Page', 'Setting', {
      sortBy: "Sales' Sort by: its label beside it",
      defaultStatus: "Manage Walkthrough's Default Status: under its toggle, with no label beside it"
    }),
    sortBy: choice(
      'Settings',
      'Sort by',
      {
        'product,game': 'Product',
        'sale-price': 'Sale Price',
        discount: 'Discount',
        'completion-time': 'Completion Time: warns it may not work on some tables',
        'ta-ratio': 'TA Ratio: warns it may not work on some tables'
      },
      { arg: 'setting', eq: 'sortBy' }
    ),
    defaultStatus: choice(
      'Settings',
      'Default Status',
      Object.fromEntries(statusOptions.map(({ value, text }) => [value, text])),
      { arg: 'setting', eq: 'defaultStatus' }
    ),
    expanded: noControl
  },
  beforeEach: withSettings(
    [sales.autoSortBy, true],
    [sales.autoSortByValue, []],
    [manageWalkthrough.defaultStatus, true],
    [manageWalkthrough.defaultStatusValue, 'In progress']
  )
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheSettingsMenu: Story = {};
