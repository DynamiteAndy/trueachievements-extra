import { mount } from '@ta-x-page';
import { siteMarkup } from '@ta-x-storybook';
import headerSignedIn from '@ta-x-test-views/home-page/header-signed-in.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { settingsMenuOpen } from '../settings-menu-open';

import { SettingsMenuButton } from './SettingsMenuButton';

// Open (the story's own arg): the settings menu's open state, which the wrench shows as active and its click toggles
interface Args {
  open: boolean;
}

// The site's signed-in header from a captured home page, straight in the page as the site's styles expect it, with the
// wrench after the gamer's toggle as the settings menu's start puts it
const InSiteHeader = () => {
  const header = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const navigationBar = header.current?.querySelector('nav');
    const gamerToggle = navigationBar?.querySelector('[data-tgl="nav-gamer"]');

    return navigationBar && gamerToggle
      ? mount(<SettingsMenuButton />, navigationBar, gamerToggle.nextSibling).unmount
      : undefined;
  }, []);

  return <header ref={header} dangerouslySetInnerHTML={{ __html: siteMarkup(headerSignedIn, 'header') }} />;
};

const meta = {
  title: 'All Pages/Settings Menu/SettingsMenuButton',
  component: SettingsMenuButton,
  render: () => <InSiteHeader />,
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

// Its Open control shows it active, as clicking it does
export const Closed: Story = {};
