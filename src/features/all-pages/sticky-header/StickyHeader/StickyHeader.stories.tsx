import { until } from '@ta-x-lib';
import { settings } from '@ta-x-storage';
import { settingArgs, settingsOn, siteMarkup } from '@ta-x-storybook';
import headerSignedIn from '@ta-x-test-views/home-page/header-signed-in.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startStickyHeader from '..';
import styles from '../styles';

import { StickyHeader } from './StickyHeader';

const { enabled, remainStuck } = settings.allPages.stickyHeader;
const fromArgs = settingArgs({ remainStuck });

// Remain Stuck (the story's own arg): the setting that keeps it in view scrolling down
interface Args {
  remainStuck: boolean;
}

// The site's signed-in header from a captured home page, straight in the page as the site's styles expect it, above a
// main column long enough to scroll, with the sticky header started on it as the feature starts it
const OnSiteHeader = () => {
  useLayoutEffect(() => startStickyHeader(), []);

  return (
    <>
      <header dangerouslySetInnerHTML={{ __html: siteMarkup(headerSignedIn, 'header') }} />
      <div class="main middle" style={{ height: '300vh' }} />
    </>
  );
};

// The feature starts once it has found the header, which the story's play mustn't scroll before
const started = (): Promise<boolean> => until(() => document.querySelector(`header.${styles.stickyHeader}`) !== null);

// A scroll the user makes (a wheel just before it), as the header slides only for those. Its scroll event is awaited,
// so two scrolls in a row aren't seen as one
const userScroll = async (top: number): Promise<void> => {
  await started();
  const scrolled = new Promise((resolve) => window.addEventListener('scroll', resolve, { once: true }));
  window.dispatchEvent(new WheelEvent('wheel'));
  window.scrollTo({ top, behavior: 'instant' });
  await scrolled;
};

const meta = {
  title: 'All Pages/Sticky Header/StickyHeader',
  component: StickyHeader,
  render: () => <OnSiteHeader />,
  args: { remainStuck: false },
  decorators: [fromArgs.decorator],
  beforeEach: [settingsOn(enabled), fromArgs.beforeEach, () => () => window.scrollTo({ top: 0, behavior: 'instant' })]
} satisfies Meta;

export default meta;

// The feature mounts it and gives its header, so its args are the story's own
type Story = StoryObj<Args>;

// In its place at the top of the page
export const AtTop: Story = {};

// Scrolled down, it slides out of view; with Remain Stuck on, it stays
export const SlidOut: Story = {
  play: async () => {
    await userScroll(600);
  }
};

// Scrolled back up part way, it slides into view
export const SlidIn: Story = {
  play: async () => {
    await userScroll(600);
    await userScroll(400);
  }
};

// A scroll the user didn't make (as a page reloaded part way down) puts it out of view without sliding
export const HiddenWithoutSliding: Story = {
  play: async () => {
    await started();
    window.scrollTo({ top: 600, behavior: 'instant' });
  }
};
