import { mount } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { markStaffPage, settingArgs } from '@ta-x-storybook';
import noPageSelected from '@ta-x-test-views/staff-walkthrough-page/no-page-selected.html?raw';
import pageLocked from '@ta-x-test-views/staff-walkthrough-page/page-locked.html?raw';
import pageSelected from '@ta-x-test-views/staff-walkthrough-page/page-selected.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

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

type Args = Record<Option, boolean> & {
  // A captured walkthrough page's markup, picked by name in Controls
  page: string;
};

// Each option put back after the story. Only settingArgs' put-back: OnPage sets the options itself, in the effect
// that starts the controller again on a fresh page
const keepOptions = settingArgs(options).beforeEach;

const allOn: Record<Option, boolean> = {
  stickyPageHistory: true,
  moveButtonsToLeft: true,
  walkthroughTeamButton: true,
  highlightPageLocked: true
};

// A captured walkthrough page in the main column, with the controller started on it as the page's entry starts it
// (mounted where the page history is) and stopped after, which gives the page back as it was. A changed option starts
// it again on a fresh copy of the page, as the site reads the options when the page loads
const OnPage = ({ page, stickyPageHistory, moveButtonsToLeft, walkthroughTeamButton, highlightPageLocked }: Args) => {
  const main = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const column = main.current;
    if (!column) {
      return undefined;
    }

    const on = { stickyPageHistory, moveButtonsToLeft, walkthroughTeamButton, highlightPageLocked };
    optionNames.forEach((name) => (options[name].value = on[name]));
    column.replaceChildren(document.createRange().createContextualFragment(page));
    const pageVersions = column.querySelector<HTMLElement>('#chWalkthroughPageVersions');
    const stop = pageVersions?.parentElement
      ? mount(<WalkthroughPage pageVersions={pageVersions} />, pageVersions.parentElement, pageVersions).unmount
      : undefined;

    return () => {
      stop?.();
      column.replaceChildren();
    };
  }, [page, stickyPageHistory, moveButtonsToLeft, walkthroughTeamButton, highlightPageLocked]);

  return (
    <div class="main middle">
      <main ref={main} />
    </div>
  );
};

const meta = {
  title: 'Staff/Walkthrough/Walkthrough Page/WalkthroughPage',
  beforeEach: [markStaffPage, keepOptions],
  render: (args: Args) => <OnPage {...args} />,
  argTypes: { page: { control: 'select', options: Object.keys(pages), mapping: pages } },
  args: {
    page: 'pageSelected',
    stickyPageHistory: false,
    moveButtonsToLeft: false,
    walkthroughTeamButton: false,
    highlightPageLocked: false
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// Controls (every story): `page`, which captured page; one per option, each starting the controller again.

// A page selected, every option off (their defaults): the page history and the preview side by side in our container.
// With every option on, on a page the walkthrough's author has open: the edit buttons moved under the page history,
// and no team button of ours, as the site gives the author its own
export const AllOff: Story = {};

// No page selected, every option on: no preview, and the site gives no Back to management button, so ours is added
export const NoPageSelected: Story = { args: { page: 'noPageSelected', ...allOn } };

// A page locked for editing, every option on: its notice highlighted, and its Edit page and Unlock buttons moved
export const PageLocked: Story = { args: { page: 'pageLocked', ...allOn } };
