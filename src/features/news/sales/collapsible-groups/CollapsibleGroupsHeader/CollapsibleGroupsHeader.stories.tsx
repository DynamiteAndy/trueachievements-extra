import { settings } from '@ta-x-storage';
import { expandedArg, settingsOn, siteMarkup } from '@ta-x-storybook';
import shocktoberGroups from '@ta-x-test-views/sale-article/shocktober-groups.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startCollapsibleGroups from '..';

import { CollapsibleGroupsHeader } from './CollapsibleGroupsHeader';

// A captured sale article's groups in the page's main column, with collapsible groups started on them as the sale
// article starts it
const OnSaleArticle = () => {
  useLayoutEffect(() => startCollapsibleGroups(), []);

  return (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: siteMarkup(shocktoberGroups, 'main') }} />
    </div>
  );
};

const meta = {
  title: 'News/Sales/Collapsible Groups/CollapsibleGroupsHeader',
  component: CollapsibleGroupsHeader,
  render: () => <OnSaleArticle />,
  args: { expanded: true },
  // No control: a control change remounts the story (the Preact renderer's remount bug), so OnSaleArticle's cleanup
  // stops the feature inside a render and the story breaks on the second change ("Cycle detected"). Shown again once
  // the renderer fix is released, merging these two stories (open-items.md)
  argTypes: { expanded: { table: { disable: true } } },
  decorators: [expandedArg],
  beforeEach: settingsOn(settings.news.sales.collapsibleGroups)
} satisfies Meta;

export default meta;

// The feature mounts it and gives its props; its only arg is `expanded`, which expandedArg matches by clicking each
// group header
type Story = StoryObj;

// Each group's headings in its header, its table showing
export const Expanded: Story = {};

// Every group's header clicked: their tables hide
export const Collapsed: Story = { args: { expanded: false } };
