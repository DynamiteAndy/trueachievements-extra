import { mount } from '@ta-x-page';
import { version } from '@ta-x-project-root/package.json';
import { siteMarkup } from '@ta-x-storybook';
import headerSignedIn from '@ta-x-test-views/home-page/signed-in-header.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { settingsTabs } from '../../../settings-tabs';
import { settingsMenuOpen } from '../settings-menu-open';
import { SettingsMenu } from '../SettingsMenu';

import { SettingsMenuButton } from './SettingsMenuButton';

// Open (the story's own arg): the settings menu's open state, which the wrench's click toggles
interface Args {
  open: boolean;
}

// The site's signed-in header from the home page captured for stories (drawn with its CSS, `sitePage`, read with the
// menu open), straight in the page as the site's styles expect it. The wrench goes after the gamer's toggle and the
// menu after the header, where the settings menu's start puts them (after the site's gamer panel, which the capture
// leaves out)
const InSiteHeader = () => {
  const header = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const navigationBar = header.current?.querySelector('nav');
    const gamerToggle = navigationBar?.querySelector('[data-tgl="nav-gamer"]');
    if (!header.current?.parentNode || !navigationBar || !gamerToggle) {
      return undefined;
    }

    const wrench = mount(<SettingsMenuButton />, navigationBar, gamerToggle.nextSibling);
    const menu = mount(
      <SettingsMenu version={version} settingsTabs={settingsTabs} />,
      header.current.parentNode,
      header.current.nextSibling
    );

    return () => {
      menu.unmount();
      wrench.unmount();
    };
  }, []);

  return <header ref={header} dangerouslySetInnerHTML={{ __html: siteMarkup(headerSignedIn, 'header') }} />;
};

const meta = {
  title: 'All Pages/Settings Menu/SettingsMenuButton',
  component: SettingsMenuButton,
  render: () => <InSiteHeader />,
  parameters: { sitePage: headerSignedIn },
  args: { open: false },
  decorators: [
    (Story, { args }) => {
      settingsMenuOpen.value = args.open;
      return <Story />;
    }
  ],
  beforeEach: () => () => (settingsMenuOpen.value = false)
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// Clicking the wrench opens and closes the menu, as its Open control does
export const Closed: Story = {};
