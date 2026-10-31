import { useTabs } from '@ta-x-ui';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { guideSites } from '../../../extra-guides/guide-sites';
import styles from '../../../extra-guides/styles';

import { TabbedSection } from './TabbedSection';

// The guide sites' tabs, as Extra Guides gives them, each showing what it's for
const siteTabs = guideSites.map(({ id, label, summary }) => ({ id, label, content: <p>{summary}</p> }));

interface SectionArgs {
  tabs: typeof siteTabs;
}

// How many of the sites' tabs show, from its control
interface StoryArgs {
  tabCount: number;
}

// Keeps which tab is selected, as its user does (useTabs), so a click selects one
const SideSection = ({ tabs }: SectionArgs) => {
  const { selected, select, tabGroupId } = useTabs(tabs[0]?.id ?? '');

  return (
    <TabbedSection
      class={styles.importGuides}
      tabs={tabs}
      selected={selected}
      onSelect={select}
      tabGroupId={tabGroupId}
    />
  );
};

// At the top of the side column, as the Extra Guides section shows it
const meta = {
  title: 'Game/Shared/TabbedSection',
  render: ({ tabCount }: StoryArgs) => (
    <div class="main middle">
      <main />
      <aside>
        <SideSection tabs={siteTabs.slice(0, tabCount)} />
      </aside>
    </div>
  ),
  args: { tabCount: siteTabs.length },
  argTypes: { tabCount: { control: { type: 'range', min: 1, max: siteTabs.length } } }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FirstSelected: Story = {};

export const OtherSelected: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('tab', { name: guideSites[1].label }));
  }
};

// Selected from the keyboard: the arrow keys move along the bar, round from the last to the first
export const SelectedByKeyboard: Story = {
  // Tab reaches the selected tab (it takes no pointer events, so it can't be clicked)
  play: async ({ userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}');
  }
};
