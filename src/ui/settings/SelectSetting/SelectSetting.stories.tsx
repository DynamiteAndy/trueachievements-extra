import { settings } from '@ta-x-storage';
import { SettingsTab, withSettings } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { SalesSettings } from '../../../features/news/sales/SalesSettings';
import { ManageWalkthroughSettings } from '../../../features/staff/walkthrough/manage-walkthrough/ManageWalkthroughSettings';

type Play = NonNullable<StoryObj['play']>;

const sales = settings.news.sales;
const { manageWalkthrough } = settings.staff.walkthrough;

// Opens a settings group by its header's button
const openGroup =
  (name: string): Play =>
  async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name }));
  };

// The sale articles' sort options in the settings menu's News tab (SalesSettings), under their Default Sort toggle:
// Sort by (a list setting) and Order (a string setting), each named by its label
const meta = {
  title: 'UI/Settings/SelectSetting',
  render: () => (
    <SettingsTab tab="news">
      <SalesSettings />
    </SettingsTab>
  ),
  play: openGroup('Sales')
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// The option whose value, split on its commas, is the list: the list from the controls, set as the story renders and
// put back after it. A column that doesn't sort on every table (ta-ratio) brings the panel's warning
export const Labelled: StoryObj<{ sortBy: string[] }> = {
  render: ({ sortBy }) => {
    sales.autoSortByValue.value = sortBy;

    return (
      <SettingsTab tab="news">
        <SalesSettings />
      </SettingsTab>
    );
  },
  args: { sortBy: ['product', 'game'] },
  beforeEach: withSettings([sales.autoSortBy, true], [sales.autoSortByValue, []])
};

// The choice saves the setting, so the dropdown shows it
export const Chosen: Story = {
  beforeEach: withSettings([sales.autoSortBy, true], [sales.autoSortByValue, ['product', 'game']]),
  play: async (context) => {
    await openGroup('Sales')(context);
    await context.userEvent.selectOptions(context.canvas.getByRole('combobox', { name: 'Sort by' }), 'Discount');
  }
};

// No label beside it, named for a screen reader only: the manage walkthrough page's status filter in the Staff tab
// (ManageWalkthroughSettings), under its Default Status toggle
export const Unlabelled: Story = {
  render: () => (
    <SettingsTab tab="staff">
      <ManageWalkthroughSettings />
    </SettingsTab>
  ),
  beforeEach: withSettings(
    [manageWalkthrough.defaultStatus, true],
    [manageWalkthrough.defaultStatusValue, 'In progress']
  ),
  play: openGroup('Manage Walkthrough')
};
