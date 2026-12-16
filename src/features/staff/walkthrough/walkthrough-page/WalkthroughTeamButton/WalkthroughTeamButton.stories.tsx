import { settings } from '@ta-x-storage';
import { markStaffPage, settingsOn } from '@ta-x-storybook';
import noPageSelected from '@ta-x-test-views/staff-walkthrough-page/no-page-selected.html?raw';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startWalkthroughPage from '..';

// A walkthrough page's address with no page selected (the fixture's walkthrough), which the page's entry checks before
// it starts
const walkthroughPageAddress = '/staff/walkthrough/walkthroughpage.aspx?walkthroughid=3567&walkthroughpageid=0';

// The walkthrough page's entry, started as on the site with Add Walkthrough Team Button on: it waits for the page
// history the story renders, then adds the button to its buttons, as the site gives none with no page selected. The
// address is a walkthrough page's only for its check, which it makes before its first wait. Hands back what stops it
const startedOnWalkthroughPage = (): (() => Promise<void>) => {
  const storybookAddress = window.location.href;
  window.history.replaceState(window.history.state, '', walkthroughPageAddress);

  try {
    const started = startWalkthroughPage();

    return async () => (await started)?.();
  } finally {
    window.history.replaceState(window.history.state, '', storybookAddress);
  }
};

// The captured walkthrough page with no page selected, the button in its page history's buttons
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Page/WalkthroughTeamButton',
  beforeEach: [
    markStaffPage,
    settingsOn(settings.staff.walkthrough.walkthroughPage.walkthroughTeamButton),
    startedOnWalkthroughPage
  ],
  render: () => (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: noPageSelected }} />
    </div>
  )
} satisfies Meta<Record<string, never>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
