import { settings } from '@ta-x-storage';
import { markStaffPage, settingsOn } from '@ta-x-storybook';
import pageSelected from '@ta-x-test-views/staff-walkthrough-page/page-selected.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { waitFor } from 'storybook/test';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startWalkthroughPage from '..';
import styles from '../styles';

// The fixture leaves the page's content out of the preview: this stands in for it, so the page scrolls past the page
// history as a long page does
const pageContentHeight = '2000px';

// A walkthrough page's address (the walkthrough and page of the fixture), which the page's entry checks before it starts
const walkthroughPageAddress = '/staff/walkthrough/walkthroughpage.aspx?walkthroughid=3567&walkthroughpageid=22623';

// The page's entry, started as on the site: the address is a walkthrough page's only for its check, which it makes
// before its first wait. Resolves with what stops it
const startOnWalkthroughPage = (): Promise<(() => void) | undefined> => {
  const storybookAddress = window.location.href;
  window.history.replaceState(window.history.state, '', walkthroughPageAddress);

  try {
    return startWalkthroughPage();
  } finally {
    window.history.replaceState(window.history.state, '', storybookAddress);
  }
};

// A captured walkthrough page with a page selected, with the walkthrough page's entry started on it (Stick Page History
// on, so its controller sticks the page history within our container) and stopped after
const OnPage = () => {
  const main = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const column = main.current;
    if (!column) {
      return undefined;
    }

    column.replaceChildren(document.createRange().createContextualFragment(pageSelected));
    column.querySelector<HTMLElement>('#divWalkthroughPagePreview')?.style.setProperty('min-height', pageContentHeight);
    const started = startOnWalkthroughPage();

    return () => {
      void started.then((stop) => {
        stop?.();
        column.replaceChildren();
      });
    };
  }, []);

  // The space below stands in for the site's footer, so the page scrolls on past the container's end
  return (
    <>
      <div class="main middle">
        <main ref={main} />
      </div>
      <div style={{ height: '100vh' }} />
    </>
  );
};

// Scrolls the story's page to `to` (given our container, once the entry has stuck the page history in it), and waits a
// frame for the page history to be placed
const scrolled = (to: (container: HTMLElement) => number) => async () => {
  const container = await waitFor(() => {
    const found = document.querySelector<HTMLElement>(`.${styles.walkthroughPageContainer}`);
    if (!found?.querySelector(`.${styles.walkthroughPageStickyPageHistory}`)) {
      throw new Error('The page history is not stuck yet');
    }

    return found;
  });

  window.scrollTo(0, to(container));
  await new Promise((placed) => requestAnimationFrame(placed));
};

// Where the container's bottom is in the page
const bottomOf = (container: HTMLElement): number => container.getBoundingClientRect().bottom + window.scrollY;

// Storybook has no site header, so the page history sticks just under the window's top
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Page/StickyPageHistory',
  beforeEach: [
    markStaffPage,
    settingsOn(settings.staff.walkthrough.walkthroughPage.stickyPageHistory),
    () => () => window.scrollTo(0, 0)
  ],
  render: () => <OnPage />
} satisfies Meta<Record<string, never>>;

export default meta;

type Story = StoryObj<typeof meta>;

// At the page's top: in its column
export const InPlace: Story = { play: scrolled(() => 0) };

// Scrolled into the page: stuck under the header's place
export const Stuck: Story = { play: scrolled(() => 600) };

// Scrolled until the container's end is nearer the window's top than the page history is tall: pinned at its bottom
export const AtEnd: Story = {
  play: scrolled((container) => {
    const pageHistory = container.querySelector('#chWalkthroughPageVersions')?.getBoundingClientRect().height ?? 0;

    return bottomOf(container) - pageHistory / 2;
  })
};
