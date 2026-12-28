import { mount } from '@ta-x-page';
import { version } from '@ta-x-project-root/package.json';
import { settingsList } from '@ta-x-storage';
import { choice, siteMarkup, toggle } from '@ta-x-storybook';
import headerSignedIn from '@ta-x-test-views/home-page/signed-in-header.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { within } from 'storybook/test';

import type { Setting } from '@ta-x-storage';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { settingsTabs } from '../../../settings-tabs';
import { settingsMenuOpen } from '../settings-menu-open';
import { SettingsMenuButton } from '../SettingsMenuButton';

import { SettingsMenu } from './SettingsMenu';

// What the menu shows: a settings tab, or a view with no tab, opened by its link in the footer
const views = { settings: null, changelogAndCredits: /^Version/, featureDocumentation: /^Feature Documentation$/ };

// The story's own args: the menu's open state (which the wrench's click toggles), the view it shows, and on the settings
// the tab, its groups all opened, and every on/off setting on or as it comes (Storybook leaves out an arg whose control
// is hidden)
interface Args {
  open: boolean;
  view: keyof typeof views;
  tab?: string;
  groupsOpen?: boolean;
  settingsOn?: boolean;
}

const switches = settingsList()
  .map(({ setting }) => setting)
  .filter((setting): setting is Setting<boolean> => typeof setting.peek() === 'boolean');

// The site's signed-in header from the home page captured for stories (drawn with its CSS, `sitePage`, read with the
// menu open), straight in the page as the site's styles expect it. The wrench goes after the gamer's toggle and the
// menu after the header, where the settings menu's start puts them (after the site's gamer panel, which the capture
// leaves out)
const InSiteHeader = ({ open, view, tab = settingsTabs[0].label, groupsOpen }: Omit<Args, 'settingsOn'>) => {
  const header = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const siteHeader = header.current;
    const navigationBar = siteHeader?.querySelector('nav');
    const gamerToggle = navigationBar?.querySelector('[data-tgl="nav-gamer"]');
    const page = siteHeader?.parentElement;
    if (!page || !navigationBar || !gamerToggle) {
      return undefined;
    }

    const wrench = mount(<SettingsMenuButton />, navigationBar, gamerToggle.nextSibling);
    const menu = mount(<SettingsMenu version={version} settingsTabs={settingsTabs} />, page, siteHeader.nextSibling);

    // Each view is built the first time it shows, so its groups are there only once it has
    const show = async (): Promise<void> => {
      const dialog = within(await within(page).findByRole('dialog'));
      const footerLink = views[view];
      if (footerLink) {
        (await dialog.findByText(footerLink)).click();
        return;
      }
      if (tab !== settingsTabs[0].label) {
        (await dialog.findByRole('tab', { name: tab })).click();
      }
      const panel = await dialog.findByRole('tabpanel', { name: tab });
      if (groupsOpen) {
        panel.querySelectorAll<HTMLElement>('.ta-x-accordion[aria-expanded="false"]').forEach((group) => group.click());
      }
    };
    if (open) {
      void show();
    }

    return () => {
      menu.unmount();
      wrench.unmount();
    };
  }, [open, view, tab, groupsOpen]);

  return <header ref={header} dangerouslySetInnerHTML={{ __html: siteMarkup(headerSignedIn, 'header') }} />;
};

const onSettings = { if: { arg: 'view', eq: 'settings' } };

// Every settings panel shows here, in its tab: none has a story of its own
const meta = {
  title: 'All Pages/Settings Menu/SettingsMenu',
  render: ({ settingsOn: _settingsOn, ...args }) => <InSiteHeader {...args} />,
  parameters: { sitePage: headerSignedIn },
  args: { open: true, view: 'settings', tab: settingsTabs[0].label, groupsOpen: false, settingsOn: false },
  argTypes: {
    open: toggle('State', 'Menu open'),
    view: choice('State', 'Showing', {
      settings: 'The settings',
      changelogAndCredits: 'The changelog and credits',
      featureDocumentation: 'The feature documentation'
    }),
    tab: choice(
      'State',
      'Selected tab',
      settingsTabs.map(({ label }) => label),
      onSettings.if
    ),
    groupsOpen: toggle('State', 'Groups opened', onSettings.if),
    settingsOn: toggle('State', 'Every setting turned on', onSettings.if)
  },
  decorators: [
    (Story, { args }) => {
      settingsMenuOpen.value = args.open;
      switches.forEach((setting) => (setting.value = args.settingsOn || setting.defaultValue));
      return <Story />;
    }
  ],
  beforeEach: () => {
    const before = switches.map((setting) => [setting, setting.peek()] as const);

    return () => {
      settingsMenuOpen.value = false;
      before.forEach(([setting, value]) => (setting.value = value));
    };
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheSiteHeader: Story = {};
