import { mount } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import { markStaffPage, siteMarkup, withSettings } from '@ta-x-storybook';
import walkthroughSelected from '@ta-x-test-views/staff-manage-walkthrough/walkthrough-selected.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ManageWalkthrough } from './ManageWalkthrough';

const { clickableTableLinks } = settings.staff.walkthrough.manageWalkthrough;

// The captured walkthrough's id: the fixture's list links are stripped to #, where the site's are postbacks carrying it
const walkthroughId = '3567';

type Prepare = (page: HTMLElement) => void;

// The captured manage page in the canvas, made ready for the story, with the page's controller mounted after the
// walkthrough's details as the page mounts it, and unmounted when the story goes
const ManagePage = ({ prepare }: { prepare?: Prepare }) => {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = page.current;
    if (!element) {
      return undefined;
    }

    element.replaceChildren(document.createRange().createContextualFragment(siteMarkup(walkthroughSelected, 'body')));
    element
      .querySelector('#lstWalkthroughIDselectedrow a')
      ?.setAttribute('href', `javascript:Postback('lstWalkthroughIDE','${walkthroughId}')`);
    prepare?.(element);

    const holder = element.querySelector<HTMLElement>('#divWalkthroughHolder');
    const editWalkthrough = element.querySelector('#chEditWalkthrough');
    if (!holder || !editWalkthrough) {
      return undefined;
    }

    return mount(<ManageWalkthrough holder={holder} />, holder, editWalkthrough.nextSibling).unmount;
  }, [prepare]);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle">
      <main ref={page} />
    </div>
  );
};

// The walkthrough's first achievement listed on a second page too (the capture's walkthrough has none, so its row is
// copied onto page 7), with the list's total counting every row, as the site's does
const duplicateFirstAchievement: Prepare = (page) => {
  const first = page.querySelector('#scrolllstWalkthroughAchievementID tr');
  const copy = first?.cloneNode(true);
  if (!(copy instanceof HTMLElement)) {
    return;
  }

  const pages = copy.querySelector('.c2');
  if (pages) {
    pages.textContent = '7';
  }
  first?.parentElement?.append(copy);
  const total = page.querySelector('#lstWalkthroughAchievementID .total');
  if (total) {
    total.textContent = `Total records: ${page.querySelectorAll('#scrolllstWalkthroughAchievementID tr').length}`;
  }
};

// A panel the site didn't draw: the Gamers panel taken away
const withoutGamersPanel: Prepare = (page) => page.querySelector('#chWalkthroughGamers')?.remove();

interface Args {
  // An achievement on two pages is one row listing both, and the total counts it once
  achievementOnTwoPages: boolean;
  // Without it, the others are still moved
  gamersPanel: boolean;
}

// The captured manage page with a walkthrough selected, on the staff pages' body class, with the table links off (their
// states: ManageWalkthroughTableLinks), and changed as its controls say
const meta = {
  title: 'Staff/Walkthrough/Manage Walkthrough/ManageWalkthrough',
  render: ({ achievementOnTwoPages, gamersPanel }) => (
    <ManagePage
      key={`${achievementOnTwoPages}-${gamersPanel}`}
      prepare={(page) => {
        if (achievementOnTwoPages) {
          duplicateFirstAchievement(page);
        }
        if (!gamersPanel) {
          withoutGamersPanel(page);
        }
      }}
    />
  ),
  args: { achievementOnTwoPages: false, gamersPanel: true },
  beforeEach: [markStaffPage, withSettings([clickableTableLinks, false])]
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// The panels moved into our column, and the Action menu's items shown as buttons in the details' row
export const WalkthroughSelected: Story = {};
