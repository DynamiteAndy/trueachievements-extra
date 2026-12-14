import { classNames } from '@ta-x-lib';
import changelog from '@ta-x-project-root/CHANGELOG.md?latest';
import credits from '@ta-x-project-root/CREDITS.md?sections';
import featureDocumentation from '@ta-x-project-root/FEATURE-DOCUMENTATION.md?sections';
import { bugs } from '@ta-x-project-root/package.json';
import { Accordion, clickOnEnterOrSpace, noJump, TabBar, TabContent, useTabs } from '@ta-x-ui';

import type { ComponentType } from 'preact';

import { HeaderPanel, HeaderPanelStyles } from '../../shared/header-panel';
import { BugReportLink } from '../BugReportLink';
import { settingsMenuOpen } from '../settings-menu-open';
import styles from '../styles';

// A feature group's tab: its id, its label in the tab bar and its settings panel
export interface SettingsTab {
  id: string;
  label: string;
  Settings: ComponentType;
}

const CHANGELOG = 'changelog-credits';
const DOCUMENTATION = 'feature-documentation';

interface SettingsMenuProps {
  version: string;
  // In the order they show; the first is selected until another is chosen
  settingsTabs: SettingsTab[];
}

// Build-time HTML from the project's own markdown (build/loaders/markdown-loader.ts)
const Markdown = ({ html, class: classes }: { html: string; class: string }) => (
  <div class={classes} dangerouslySetInnerHTML={{ __html: html }} />
);

// The settings menu: a tab per feature, the changelog and credits, the feature documentation and the footer links. Its
// settings are signals (storage/settings-tree.ts): each row shows and saves its own, and a change elsewhere (another
// tab) shows at once. The version and documentation links show their view (a panel with no tab) in place of the current
// tab, or go back to it
export const SettingsMenu = ({ version, settingsTabs }: SettingsMenuProps) => {
  // Whether it's open: shared with the wrench, which is mounted elsewhere (settings-menu-open.ts)
  const open = settingsMenuOpen.value;
  const tabs = useTabs(settingsTabs[0].id);
  // A tab or view shows only while the menu is open, and each is built the first time it shows (lazy): the menu is on
  // every page, but most visits never open it
  const shows = (id: string): boolean => open && tabs.selected === id;

  return (
    <HeaderPanel
      open={settingsMenuOpen}
      label="TrueAchievements Extra Settings"
      closeLabel="Close Settings"
      class={classNames(styles.jsFeature, styles.menu)}
      buttonClass={styles.jsWrench}
      bar={<TabBar tabs={settingsTabs} selected={tabs.selected} onSelect={tabs.select} class="tabs-nav" />}
    >
      {settingsTabs.map(({ id, Settings }) => (
        <TabContent key={id} id={id} visible={shows(id)} lazy class="t-settings">
          <Settings />
        </TabContent>
      ))}

      <TabContent id={CHANGELOG} visible={shows(CHANGELOG)} lazy class="t-settings" label="Changelog and credits">
        <Markdown html={changelog} class={styles.changelogWrapper} />
        <Markdown html={credits.intro} class={styles.creditsWrapper} />
        {/* The libraries the addon is built with, closed until opened */}
        {credits.sections.map(({ title, html }) => (
          <Accordion key={title} title={title}>
            <Markdown html={html} class={styles.creditsWrapper} />
          </Accordion>
        ))}
      </TabContent>

      <TabContent
        id={DOCUMENTATION}
        visible={shows(DOCUMENTATION)}
        lazy
        class="t-settings"
        label="Feature documentation"
      >
        <Markdown html={featureDocumentation.intro} class={styles.documentationWrapper} />
        {/* A section per settings tab, in the menu's order, each closed until opened */}
        {featureDocumentation.sections.map(({ title, html }) => (
          <Accordion key={title} title={title}>
            <Markdown html={html} class={styles.documentationWrapper} />
          </Accordion>
        ))}
      </TabContent>

      <div class={classNames('t-settings open', HeaderPanelStyles.footer, styles.footer)}>
        <ul class="list-links buttons">
          <li>
            <BugReportLink version={version} />
          </li>
          <li>
            <a href={`${bugs.url}/new?template=feature_request.md`} target="_blank" rel="noopener noreferrer">
              Request a Feature
            </a>
          </li>
        </ul>

        <div class="title">
          <span>TrueAchievements Extra</span>
          <div class="ta-x-flex-break"></div>
          <a href="#" role="button" onClick={noJump(() => tabs.toggleView(CHANGELOG))} onKeyDown={clickOnEnterOrSpace}>
            Version {version}
          </a>
          <span>|</span>
          <a
            href="#"
            role="button"
            onClick={noJump(() => tabs.toggleView(DOCUMENTATION))}
            onKeyDown={clickOnEnterOrSpace}
          >
            Feature Documentation
          </a>
        </div>
      </div>
    </HeaderPanel>
  );
};
