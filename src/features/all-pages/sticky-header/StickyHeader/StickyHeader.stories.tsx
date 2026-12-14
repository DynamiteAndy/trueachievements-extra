import { settings } from '@ta-x-storage';
import { choice, settingToggle, settingArgs, settingsOn, siteMarkup } from '@ta-x-storybook';
import headerSignedIn from '@ta-x-test-views/home-page/signed-in-header.html?raw';
import { useLayoutEffect } from 'preact/hooks';
import { waitFor } from 'storybook/test';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startStickyHeader from '..';
import styles from '../styles';

import { StickyHeader } from './StickyHeader';

const { enabled, remainStuck } = settings.allPages.stickyHeader;
const fromArgs = settingArgs({ remainStuck });

// Remain Stuck (the story's own arg): the setting that keeps it in view scrolling down. Scroll (the story's own arg):
// the scroll made once the header is found
interface Args {
  remainStuck: boolean;
  scroll: Scroll;
}

const scrolls = {
  top: 'Not at all: at the top of the page, for you to scroll',
  slidOut: 'Down: slides out of view (stays with Remain Stuck on)',
  slidIn: 'Down then back up part way: slides into view',
  jumped: "Down, not the user's (as a page reloaded part way down): out of view without sliding"
};

type Scroll = keyof typeof scrolls;

// The feature starts once it has found the header, which a scroll mustn't come before
const started = (): Promise<void> =>
  waitFor(() => {
    if (!document.querySelector(`header.${styles.stickyHeader}`)) {
      throw new Error("The sticky header hasn't started yet");
    }
  });

// A scroll the user makes (a wheel just before it), as the header slides only for those. Its scroll event is awaited,
// so two scrolls in a row aren't seen as one
const userScroll = async (top: number): Promise<void> => {
  const scrolled = new Promise((resolve) => window.addEventListener('scroll', resolve, { once: true }));
  window.dispatchEvent(new WheelEvent('wheel'));
  window.scrollTo({ top, behavior: 'instant' });
  await scrolled;
};

const scrollAs = async (scroll: Scroll): Promise<void> => {
  await started();

  if (scroll === 'slidOut') {
    await userScroll(600);
  } else if (scroll === 'slidIn') {
    await userScroll(600);
    await userScroll(400);
  } else if (scroll === 'jumped') {
    window.scrollTo({ top: 600, behavior: 'instant' });
  }
};

// The site's signed-in header from the home page captured for stories (drawn with its CSS, `sitePage`), straight in
// the page as the site's styles expect it, above a main column long enough to scroll, with the sticky header started
// on it as the feature starts it. A new Scroll starts again from the top with the feature restarted, so each is seen
// from a page that has just loaded. The feature starts only once the page is back at the top, as the scroll there
// arrives after the change and would otherwise be taken for the new one
const OnSiteHeader = ({ scroll }: Pick<Args, 'scroll'>) => {
  useLayoutEffect(() => {
    let stopped = false;
    let stop: (() => void) | undefined;

    const begin = async (): Promise<void> => {
      if (window.scrollY !== 0) {
        const atTop = new Promise((resolve) => window.addEventListener('scroll', resolve, { once: true }));
        window.scrollTo({ top: 0, behavior: 'instant' });
        await atTop;
      }

      if (!stopped) {
        stop = startStickyHeader();
        await scrollAs(scroll);
      }
    };

    void begin();

    return () => {
      stopped = true;
      stop?.();
    };
  }, [scroll]);

  return (
    <>
      <header dangerouslySetInnerHTML={{ __html: siteMarkup(headerSignedIn, 'header') }} />
      <div class="main middle" style={{ height: '300vh' }} />
    </>
  );
};

const meta = {
  title: 'All Pages/Sticky Header/StickyHeader',
  component: StickyHeader,
  render: ({ scroll }) => <OnSiteHeader scroll={scroll as Scroll} />,
  parameters: { sitePage: headerSignedIn },
  args: { remainStuck: false, scroll: 'top' },
  argTypes: {
    remainStuck: settingToggle('Remain Stuck'),
    scroll: choice('State', 'Scrolled', scrolls)
  },
  decorators: [fromArgs.decorator],
  beforeEach: [settingsOn(enabled), fromArgs.beforeEach, () => () => window.scrollTo({ top: 0, behavior: 'instant' })]
} satisfies Meta;

export default meta;

// The feature mounts it and gives its header, so its args are the story's own
type Story = StoryObj<Args>;

export const OnTheSiteHeader: Story = {};
