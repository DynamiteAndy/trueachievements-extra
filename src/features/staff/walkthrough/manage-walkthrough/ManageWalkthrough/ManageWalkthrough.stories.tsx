import { mount } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import {
  choice,
  eachRun,
  forgetCaptures,
  markStaffPage,
  settingToggle,
  siteMarkup,
  toggle,
  type CapturedWalkthrough,
  withSettings
} from '@ta-x-storybook';
import achievementsPage from '@ta-x-test-views/game-achievements/asdivine-dios-for-walkthrough.html?raw';
import vivaPinataAchievements from '@ta-x-test-views/game-achievements/viva-pinata-for-walkthrough.html?raw';
import vivaPinataGfwlAchievements from '@ta-x-test-views/game-achievements/viva-pinata-gfwl-for-walkthrough.html?raw';
import walkthroughSelected from '@ta-x-test-views/staff-manage-walkthrough/asdivine-dios-walkthrough-selected.html?raw';
import pageSelected from '@ta-x-test-views/staff-manage-walkthrough/page-selected.html?raw';
import gameStack from '@ta-x-test-views/staff-manage-walkthrough/viva-pinata-game-stack.html?raw';
import previewPage from '@ta-x-test-views/staff-walkthrough-preview/asdivine-dios.html?raw';
import gameStackPreview from '@ta-x-test-views/staff-walkthrough-preview/viva-pinata-game-stack.html?raw';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addMissingButtons } from '../add-missing-buttons';

import { ManageWalkthrough } from './ManageWalkthrough';

const { addMissingButtons: missingButtons, clickableTableLinks } = settings.staff.walkthrough.manageWalkthrough;

// The pages the table links fetch, answered from their captures (the site can't be fetched from here): the
// walkthrough's preview and its games' achievements
const previewPath = '/staff/walkthrough/walkthroughpreview.aspx';

const asdivineDios: CapturedWalkthrough = {
  walkthroughId: '3567',
  pages: {
    [previewPath]: previewPage,
    '/game/Asdivine-Dios/achievements': achievementsPage
  }
};

// Walkthrough 616, a game stack: Viva Piñata's Xbox 360 and GFWL versions, the same names on each one's page
const vivaPinata: CapturedWalkthrough = {
  walkthroughId: '616',
  pages: {
    [previewPath]: gameStackPreview,
    '/game/Viva-Pinata/achievements': vivaPinataAchievements,
    '/game/Viva-Pinata-PC/achievements': vivaPinataGfwlAchievements
  }
};

// Each captured manage page
const views = {
  // Asdivine Dios (3567) selected, one game
  walkthrough: { html: walkthroughSelected, walkthrough: asdivineDios },
  // Viva Piñata (616) selected, a game stack: each achievement named with its first version and linked to it, then each
  // other version's link in brackets after a comma, "Longevity (X360), (GFWL)". The achievement missing from the list
  // is added once, not once per version
  gameStack: { html: gameStack, walkthrough: vivaPinata },
  // One of Area 86's pages selected: the site draws the details and pages only, and leaves out the buttons ours adds
  page: { html: pageSelected, walkthrough: undefined }
} satisfies Record<string, { html: string; walkthrough: CapturedWalkthrough | undefined }>;

type View = keyof typeof views;

const viewLabels: Record<View, string> = {
  walkthrough: 'A walkthrough selected (Asdivine Dios)',
  gameStack: 'A game stack selected (Viva Piñata)',
  page: "One of a walkthrough's pages selected (Area 86)"
};

// How the pages the table links fetch answer
const tableLinks = {
  off: 'Off: the tables as the site drew them',
  on: 'On, every page read',
  achievementsStillLoading:
    "On, the preview read, the games' achievements pages not yet: only the games and gamers linked",
  previewUnreadable: "On, the preview couldn't be read: the tables stay as the site drew them"
} as const;

type TableLinks = keyof typeof tableLinks;

interface Args {
  view: View;
  // The games', gamers' and achievements' names linked, and the achievements the walkthrough doesn't list added to its
  // list, counted after its total
  tableLinks: TableLinks;
  // An achievement on two pages is one row listing both, and the total counts it once
  achievementOnTwoPages: boolean;
  // Without it, the others are still moved
  gamersPanel: boolean;
  // Ready for review, Add page, Preview and View and edit content, which the site leaves out while a page is selected
  missingButtons: boolean;
}

// What the canvas now shows, for the fetch stand-in (meta's beforeEach) to answer from
const showing: Pick<Args, 'view' | 'tableLinks'> = { view: 'walkthrough', tableLinks: 'on' };

// The walkthrough's captured pages answering the table links' fetches as its table links control says (the site can't be
// fetched from here), a page that never answers or answers with an error included. Every other request goes on as
// usual. Returns the put-back
const answerLikeTheSite = (): (() => void) => {
  const fetchBefore = window.fetch;
  window.fetch = (input, init) => {
    const { pathname } = new URL(input instanceof Request ? input.url : String(input), window.location.href);
    const page = views[showing.view].walkthrough?.pages[pathname];
    if (page === undefined) {
      return fetchBefore(input, init);
    }
    if (showing.tableLinks === 'previewUnreadable' && pathname === previewPath) {
      return Promise.resolve(new Response('', { status: 500 }));
    }
    if (showing.tableLinks === 'achievementsStillLoading' && pathname !== previewPath) {
      return new Promise<Response>(() => undefined);
    }

    return Promise.resolve(new Response(page, { status: 200, headers: { 'Content-Type': 'text/html' } }));
  };

  return () => {
    window.fetch = fetchBefore;
  };
};

// What was kept of those pages, dropped before each read so it answers afresh
const forgetPages = (): Promise<void> =>
  Promise.all([forgetCaptures(asdivineDios), forgetCaptures(vivaPinata)]).then(() => undefined);

// The list's total as the rows it has: the captures keep a few of the walkthrough's rows, and the site's total of them all
const countRows = (page: HTMLElement): void => {
  const total = page.querySelector('#lstWalkthroughAchievementID .total');
  if (total) {
    total.textContent = `Total records: ${page.querySelectorAll('#scrolllstWalkthroughAchievementID tr').length}`;
  }
};

// The walkthrough's first achievement listed on a second page too (the capture's walkthrough has none, so its row is
// copied onto page 7)
const duplicateFirstAchievement = (page: HTMLElement): void => {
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
};

// A panel the site didn't draw: the Gamers panel taken away
const withoutGamersPanel = (page: HTMLElement): void => page.querySelector('#chWalkthroughGamers')?.remove();

// The captured manage page in the canvas, once what earlier reads kept is dropped, changed as the controls say, then
// started as the page's entry starts it: the controller after the walkthrough's details once the site has drawn its
// panels (a walkthrough selected), and the missing buttons. Stopped when the story goes
const ManagePage = ({ view, achievementOnTwoPages, gamersPanel }: Args) => {
  const page = useRef<HTMLElement>(null);
  const [forgotten, setForgotten] = useState(false);

  useEffect(() => {
    void forgetPages().then(() => setForgotten(true));
  }, []);

  useLayoutEffect(() => {
    const element = page.current;
    if (!element || !forgotten) {
      return undefined;
    }

    element.replaceChildren(document.createRange().createContextualFragment(siteMarkup(views[view].html, 'main')));
    if (achievementOnTwoPages) {
      duplicateFirstAchievement(element);
    }
    countRows(element);
    if (!gamersPanel) {
      withoutGamersPanel(element);
    }

    const holder = element.querySelector<HTMLElement>('#divWalkthroughHolder');
    const editWalkthrough = element.querySelector('#chEditWalkthrough');
    const controller =
      holder && editWalkthrough && holder.childElementCount > 2
        ? mount(<ManageWalkthrough holder={holder} />, holder, editWalkthrough.nextSibling)
        : undefined;
    const removeMissingButtons = addMissingButtons();

    return () => {
      removeMissingButtons();
      controller?.unmount();
    };
  }, [view, achievementOnTwoPages, gamersPanel, forgotten]);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle no-aside">
      <main class="no-aside" ref={page} />
    </div>
  );
};

const withAWalkthroughSelected = { if: { arg: 'view', neq: 'page' } };

// The whole manage page, on its captured site CSS and the staff pages' body class: with a walkthrough selected, the
// panels moved into our column and the Action menu's items shown as buttons in the details' row. The settings are set
// from their controls (the page drawn again when any changes, as the controller reads them as it mounts) and put back
// after the story
const meta = {
  title: 'Staff/Walkthrough/Manage Walkthrough/ManageWalkthrough',
  render: (args) => {
    showing.view = args.view;
    showing.tableLinks = args.tableLinks;
    return <ManagePage key={JSON.stringify(args)} {...args} />;
  },
  args: {
    view: 'walkthrough',
    tableLinks: 'on',
    achievementOnTwoPages: false,
    gamersPanel: true,
    missingButtons: true
  },
  argTypes: {
    view: choice('Page', 'Page', viewLabels),
    gamersPanel: toggle('Page', 'With the gamers panel', withAWalkthroughSelected.if),
    achievementOnTwoPages: toggle('Page', 'With an achievement on two pages', withAWalkthroughSelected.if),
    tableLinks: choice('Settings', 'Clickable Table Links', tableLinks, withAWalkthroughSelected.if),
    missingButtons: settingToggle('Add Missing Buttons', { arg: 'view', eq: 'page' })
  },
  parameters: { sitePage: ({ view }: Args) => views[view].html },
  decorators: [
    (Story, { args }) => {
      // Storybook leaves out an arg whose control is hidden
      clickableTableLinks.value = args.tableLinks !== undefined && args.tableLinks !== 'off';
      missingButtons.value = Boolean(args.missingButtons);
      return <Story />;
    }
  ],
  // What the reads kept is dropped after the story too, so nothing stays behind
  beforeEach: [
    markStaffPage,
    withSettings([clickableTableLinks, false], [missingButtons, false]),
    eachRun(answerLikeTheSite),
    () => forgetPages
  ]
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WholePage: Story = {};
