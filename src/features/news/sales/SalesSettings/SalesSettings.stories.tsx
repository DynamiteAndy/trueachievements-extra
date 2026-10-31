import { settings } from '@ta-x-storage';
import { expandedArg, settingArgs, settingsTab, withSettings } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { SalesSettings } from './SalesSettings';

const sales = settings.news.sales;

// The story's own args: the settings, set from their controls and put back after the story. Default Sort on shows its
// column and order under it, and a column that doesn't sort on every table (TA Ratio, Completion Time) warns so under
// its select; Highlight Wishlist Items on shows its bundles setting under it
interface Args {
  expanded: boolean;
  autoSortBy: boolean;
  sortColumn: string;
  sortOrder: string;
  hideOwnedItems: boolean;
  hideUnobtainableItems: boolean;
  highlightWishlistItems: boolean;
  highlightBundles: boolean;
  collapsibleGroups: boolean;
}

const fromArgs = settingArgs({
  autoSortBy: sales.autoSortBy,
  sortOrder: sales.autoSortByOrder,
  hideOwnedItems: sales.hideOwnedItems,
  hideUnobtainableItems: sales.hideUnobtainableItems,
  highlightWishlistItems: sales.highlightWishlistItems,
  highlightBundles: sales.highlightBundlesContainingWishlistItems,
  collapsibleGroups: sales.collapsibleGroups
});

// In the settings menu's News tab. Expanded opens or closes its group, by clicking the header as a user would
const meta = {
  title: 'News/Sales/SalesSettings',
  component: SalesSettings,
  args: {
    expanded: true,
    autoSortBy: false,
    sortColumn: 'product,game',
    sortOrder: 'asc',
    hideOwnedItems: false,
    hideUnobtainableItems: false,
    highlightWishlistItems: false,
    highlightBundles: false,
    collapsibleGroups: false
  },
  argTypes: {
    sortColumn: {
      control: 'select',
      options: ['product,game', 'sale-price', 'discount', 'completion-time', 'ta-ratio']
    },
    sortOrder: { control: 'inline-radio', options: ['asc', 'desc'] }
  },
  decorators: [
    settingsTab('news'),
    fromArgs.decorator,
    // The sort column's select holds a list setting as its comma-joined value
    (Story, { args }) => {
      sales.autoSortByValue.value = args.sortColumn.split(',');
      return <Story />;
    },
    expandedArg
  ],
  // The sort column isn't one of fromArgs' settings, so it's put back on its own
  beforeEach: [fromArgs.beforeEach, withSettings([sales.autoSortByValue, ['product', 'game']])]
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllOff: Story = {};
