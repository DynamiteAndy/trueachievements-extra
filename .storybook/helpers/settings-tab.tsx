import { TabBar, TabContent } from '@ta-x-ui';

import type { ComponentChildren } from 'preact';
import type { Decorator } from 'storybook-preact-rsbuild';

import styles from '../../src/features/all-pages/settings-menu/styles';
import { HeaderPanelStyles } from '../../src/features/all-pages/shared/header-panel';
import { settingsTabs } from '../../src/features/settings-tabs';

type SettingsTabId = (typeof settingsTabs)[number]['id'];

// One of the settings menu's tabs, open, as the menu lays it out (SettingsMenu.tsx): the dialog, its tab bar with
// this tab selected, and the tab's panel, so a settings panel shows with the menu's styles and its panel is named by its
// tab. The menu spans the site's 1200px page and opens at its right; here it's held at the window's right instead, so a
// preview narrower than the page still shows the panel whole
export const SettingsTab = ({ tab, children }: { tab: SettingsTabId; children: ComponentChildren }) => {
  const { label } = settingsTabs.find(({ id }) => id === tab) ?? settingsTabs[0];

  return (
    <div
      class={`${HeaderPanelStyles.panel} ${styles.jsFeature} ${styles.menu} nav-gamer open`}
      role="dialog"
      aria-modal="true"
      aria-label="TrueAchievements Extra Settings"
      style={{ position: 'fixed', top: 0, right: 0, left: 'auto', width: 'auto' }}
    >
      <div class="middle">
        <div class="wrap">
          <div class="labels">
            <TabBar tabs={[{ id: tab, label }]} selected={tab} onSelect={() => undefined} class="tabs-nav" />
          </div>
          <div class="contents">
            <TabContent id={tab} visible class="t-settings">
              {children}
            </TabContent>
          </div>
        </div>
      </div>
    </div>
  );
};

// The same, as a story's decorator: `decorators: [settingsTab('games')]`
export const settingsTab =
  (tab: SettingsTabId): Decorator =>
  (Story) => (
    <SettingsTab tab={tab}>
      <Story />
    </SettingsTab>
  );
