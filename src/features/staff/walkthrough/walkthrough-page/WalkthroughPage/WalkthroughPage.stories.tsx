import { mount } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { choice, markStaffPage, settingToggle, settingArgs, siteMarkup } from '@ta-x-storybook';
import noPageSelected from '@ta-x-test-views/staff-walkthrough-page/asdivine-dios-no-page-selected.html?raw';
import pageLocked from '@ta-x-test-views/staff-walkthrough-page/asdivine-dios-page-locked.html?raw';
import pageSelected from '@ta-x-test-views/staff-walkthrough-page/asdivine-dios-page-selected.html?raw';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { waitFor } from 'storybook/test';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import styles from '../styles';

import { WalkthroughPage } from './WalkthroughPage';

const { walkthroughPage } = settings.staff.walkthrough;
const options = {
  stickyPageHistory: walkthroughPage.stickyPageHistory,
  moveButtonsToLeft: walkthroughPage.moveButtonsToLeft,
  walkthroughTeamButton: walkthroughPage.walkthroughTeamButton,
  highlightPageLocked: walkthroughPage.highlightPageLocked
};
type Option = keyof typeof options;
const optionNames = Object.keys(options) as Option[];

const pages = { pageSelected, noPageSelected, pageLocked };

// The capture keeps only the start of the page's content: this stands in for the rest, so the page scrolls past the
// page history as a long page does
const pageContentHeight = '2000px';

// Scrolls the story's page to `to` (given our container, once the entry has stuck the page history in it), and waits a
// frame for the page history to be placed
const scrollTo = async (to: (container: HTMLElement) => number) => {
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

// Where the page is scrolled to, and where the page history is then
const scrolls = {
  inPlace: 'Not at all: the page history in its column',
  stuck: "Into the page: stuck under the header's place",
  atEnd: "Until the container's end is nearer the window's top than the page history is tall: pinned at its bottom"
} as const;

type Scroll = keyof typeof scrolls;

const scrollTops: Record<Scroll, (container: HTMLElement) => number> = {
  inPlace: () => 0,
  stuck: () => 600,
  atEnd: (container) => {
    const pageHistory = container.querySelector('#chWalkthroughPageVersions')?.getBoundingClientRect().height ?? 0;

    return bottomOf(container) - pageHistory / 2;
  }
};

// Each option but the sticky page history is offered only on the pages it changes (Storybook leaves out an arg whose
// control is hidden)
type Args = Partial<Record<Option, boolean>> & {
  page: keyof typeof pages;
  scroll: Scroll;
};

// Each option put back after the story. Only settingArgs' put-back: OnPage sets the options itself, in the effect
// that starts the controller again on a fresh page
const keepOptions = settingArgs(options).beforeEach;

// A captured walkthrough page in the main column, with the controller started on it as the page's entry starts it
// (mounted where the page history is) and stopped after, which gives the page back as it was. A changed option starts
// it again on a fresh copy of the page, as the site reads the options when the page loads
const OnPage = ({
  page,
  stickyPageHistory = false,
  moveButtonsToLeft = false,
  walkthroughTeamButton = false,
  highlightPageLocked = false,
  scroll
}: Args) => {
  const main = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const column = main.current;
    if (!column) {
      return undefined;
    }

    const on = { stickyPageHistory, moveButtonsToLeft, walkthroughTeamButton, highlightPageLocked };
    optionNames.forEach((name) => (options[name].value = on[name]));
    column.replaceChildren(document.createRange().createContextualFragment(siteMarkup(pages[page], 'main')));
    if (stickyPageHistory) {
      column
        .querySelector<HTMLElement>('#divWalkthroughPagePreview')
        ?.style.setProperty('min-height', pageContentHeight);
    }
    const pageVersions = column.querySelector<HTMLElement>('#chWalkthroughPageVersions');
    const stop = pageVersions?.parentElement
      ? mount(<WalkthroughPage pageVersions={pageVersions} />, pageVersions.parentElement, pageVersions).unmount
      : undefined;

    return () => {
      stop?.();
      column.replaceChildren();
    };
  }, [page, stickyPageHistory, moveButtonsToLeft, walkthroughTeamButton, highlightPageLocked]);

  // Once the page history is stuck, and again when a control changes
  useEffect(() => {
    if (stickyPageHistory) {
      void scrollTo(scrollTops[scroll]);
    }
  }, [page, stickyPageHistory, moveButtonsToLeft, walkthroughTeamButton, highlightPageLocked, scroll]);

  // The space below stands in for the site's footer, so the page scrolls on past the container's end. Storybook has no
  // site header, so the page history sticks just under the window's top
  return (
    <>
      <div class="main middle no-aside">
        <main class="no-aside" ref={main} />
      </div>
      {stickyPageHistory && <div style={{ height: '100vh' }} />}
    </>
  );
};

const meta = {
  title: 'Staff/Walkthrough/Walkthrough Page/WalkthroughPage',
  beforeEach: [markStaffPage, keepOptions, () => () => window.scrollTo(0, 0)],
  render: (args: Args) => <OnPage {...args} />,
  argTypes: {
    page: choice('Page', 'Page', {
      pageSelected: 'A page selected',
      noPageSelected: 'No page selected',
      pageLocked: 'A page selected, locked for editing'
    }),
    stickyPageHistory: settingToggle('Stick Page History To The Left'),
    moveButtonsToLeft: settingToggle('Move Buttons To The Left', { arg: 'page', neq: 'noPageSelected' }),
    walkthroughTeamButton: settingToggle('Add Walkthrough Team Button', { arg: 'page', eq: 'noPageSelected' }),
    highlightPageLocked: settingToggle('Highlight Page Locked Message', { arg: 'page', eq: 'pageLocked' }),
    scroll: choice('State', 'Scrolled', scrolls, { arg: 'stickyPageHistory', truthy: true })
  },
  parameters: { sitePage: ({ page }: Args) => pages[page] },
  args: {
    page: 'pageSelected',
    stickyPageHistory: false,
    moveButtonsToLeft: false,
    walkthroughTeamButton: false,
    highlightPageLocked: false,
    scroll: 'inPlace'
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// - A page selected: the page history and the preview side by side in our container. Moving the buttons puts the edit
//   buttons under the page history
// - No page selected: no preview. The site gives no Back to management button here, so ours can be added
// - A page locked for editing: its notice can be highlighted, and its Edit page and Unlock buttons moved
export const OnAWalkthroughPage: Story = {};
