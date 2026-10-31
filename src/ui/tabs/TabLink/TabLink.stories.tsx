import { version } from '@ta-x-project-root/package.json';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { settingsMenuOpen } from '../../../features/all-pages/settings-menu';
import { SettingsMenu } from '../../../features/all-pages/settings-menu/SettingsMenu';
import { guideSites } from '../../../features/game/extra-guides/guide-sites';
import extraGuidesStyles from '../../../features/game/extra-guides/styles';
import { TabbedSection } from '../../../features/game/shared/guide-sites/TabbedSection';
import { settingsTabs } from '../../../features/settings-tabs';
import { useTabs } from '../use-tabs';

// Extra Guides' section in the side column, as ImportGuides lays it out, with a tab per guide site (each tab's panel
// left empty: its guide links have stories of their own), keeping which is selected as ImportGuides does
const ExtraGuides = () => {
  const tabs = useTabs(guideSites[0].id);

  return (
    <div class="main middle">
      <main />
      <aside>
        <TabbedSection
          class={extraGuidesStyles.importGuides}
          selected={tabs.selected}
          onSelect={tabs.select}
          tabGroupId={tabs.tabGroupId}
          tabs={guideSites.map(({ id, label }) => ({ id, label, content: null }))}
        />
      </aside>
    </div>
  );
};

// The tabs of Extra Guides' section, marked along their top
const meta = {
  title: 'UI/Tabs/TabLink',
  render: () => <ExtraGuides />
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

// The first selected and in the Tab order; the others not
export const BorderTop: Story = {};

export const Clicked: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('tab', { name: guideSites[2].label }));
  }
};

// The settings menu's tabs, marked along their bottom
export const BorderBottom: Story = {
  render: () => <SettingsMenu version={version} settingsTabs={settingsTabs} />,
  beforeEach: () => {
    settingsMenuOpen.value = true;

    return () => (settingsMenuOpen.value = false);
  }
};
