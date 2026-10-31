import { mount } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import {
  answerFetches,
  type CapturedWalkthrough,
  forgetCaptures,
  markStaffPage,
  siteMarkup,
  withSettings
} from '@ta-x-storybook';
import achievementsPage from '@ta-x-test-views/game-achievements/asdivine-dios.html?raw';
import vivaPinataGfwlAchievements from '@ta-x-test-views/game-achievements/viva-pinata-gfwl.html?raw';
import vivaPinataAchievements from '@ta-x-test-views/game-achievements/viva-pinata.html?raw';
import gameStack from '@ta-x-test-views/staff-manage-walkthrough/game-stack.html?raw';
import walkthroughSelected from '@ta-x-test-views/staff-manage-walkthrough/walkthrough-selected.html?raw';
import previewPage from '@ta-x-test-views/staff-walkthrough-preview/for-walkthrough-selected.html?raw';
import gameStackPreview from '@ta-x-test-views/staff-walkthrough-preview/game-stack.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { ManageWalkthrough } from '../ManageWalkthrough';

const { clickableTableLinks } = settings.staff.walkthrough.manageWalkthrough;

// The pages the table links fetch, answered from their captures (the site can't be fetched from here): the
// walkthrough's preview and its games' achievements
const asdivineDios: CapturedWalkthrough = {
  walkthroughId: '3567',
  pages: {
    '/staff/walkthrough/walkthroughpreview.aspx': previewPage,
    '/game/Asdivine-Dios/achievements': achievementsPage
  }
};

// Walkthrough 616, a game stack: Viva Piñata's Xbox 360 and GFWL versions, the same names on each one's page
const vivaPinata: CapturedWalkthrough = {
  walkthroughId: '616',
  pages: {
    '/staff/walkthrough/walkthroughpreview.aspx': gameStackPreview,
    '/game/Viva-Pinata/achievements': vivaPinataAchievements,
    '/game/Viva-Pinata-PC/achievements': vivaPinataGfwlAchievements
  }
};

// A captured manage page, and the walkthrough selected in it
interface CapturedManagePage {
  html: string;
  walkthrough: CapturedWalkthrough;
}

const walkthroughSelectedPage: CapturedManagePage = { html: walkthroughSelected, walkthrough: asdivineDios };

// The captured manage page in the canvas, with the page's controller mounted after the
// walkthrough's details as the page mounts it, and unmounted when the story goes
const ManagePage = ({ capture }: { capture: CapturedManagePage }) => {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = page.current;
    if (!element) {
      return undefined;
    }

    element.replaceChildren(document.createRange().createContextualFragment(siteMarkup(capture.html, 'body')));
    // The fixture's list links are stripped to #, where the site's are postbacks carrying the walkthrough's id
    element
      .querySelector('#lstWalkthroughIDselectedrow a')
      ?.setAttribute('href', `javascript:Postback('lstWalkthroughIDE','${capture.walkthrough.walkthroughId}')`);

    const holder = element.querySelector<HTMLElement>('#divWalkthroughHolder');
    const editWalkthrough = element.querySelector('#chEditWalkthrough');
    if (!holder || !editWalkthrough) {
      return undefined;
    }

    return mount(<ManageWalkthrough holder={holder} />, holder, editWalkthrough.nextSibling).unmount;
  }, [capture]);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle">
      <main ref={page} />
    </div>
  );
};

// What was kept of those pages, dropped before and after each story, so each reads them afresh
const forgetPages = async (): Promise<() => Promise<void>> => {
  const forget = () => Promise.all([forgetCaptures(asdivineDios), forgetCaptures(vivaPinata)]).then(() => undefined);
  await forget();

  return forget;
};

// What answerFetches can't give: a page that never answers, or that answers with an error. Every other request goes on
// as usual. Returns the put-back
const withholdPage = (path: string, answer: 'never' | 'error') => (): (() => void) => {
  const fetchBefore = window.fetch;
  window.fetch = (input, init) => {
    if (new URL(input instanceof Request ? input.url : String(input), window.location.href).pathname !== path) {
      return fetchBefore(input, init);
    }

    return answer === 'never'
      ? new Promise<Response>(() => undefined)
      : Promise.resolve(new Response('', { status: 500 }));
  };

  return () => {
    window.fetch = fetchBefore;
  };
};

const answerPages = () => answerFetches(asdivineDios.pages);

// Through the page's controller, which renders the table links with the panels it moves, on the captured manage page
// with a walkthrough selected and the staff pages' body class. The setting is set from its control (the page drawn again
// when it changes, as the controller reads it as it mounts) and put back after the story
const meta = {
  title: 'Staff/Walkthrough/Manage Walkthrough/ManageWalkthroughTableLinks',
  render: ({ on }, { parameters }) => (
    <ManagePage
      key={String(on)}
      capture={(parameters.capture as CapturedManagePage | undefined) ?? walkthroughSelectedPage}
    />
  ),
  args: { on: true },
  decorators: [
    (Story, { args }) => {
      clickableTableLinks.value = args.on;
      return <Story />;
    }
  ],
  beforeEach: [markStaffPage, withSettings([clickableTableLinks, false]), forgetPages]
} satisfies Meta<{ on: boolean }>;

export default meta;

type Story = StoryObj<typeof meta>;

// The setting on in the two stories that stand for pages not answering: off, they'd be Linked's off
const onOnly = { on: { table: { disable: true } } };

// The games' and gamers' names linked to their pages, the achievements' to theirs, and the games' achievements the
// walkthrough doesn't list added to its list, counted after its total. Off: the tables as the site drew them
export const Linked: Story = { beforeEach: answerPages };

// A game stack (walkthrough 616): each achievement named with its first version and linked to it, then each other
// version's link in brackets after a comma: "Longevity (X360), (GFWL)". The achievement missing from the list is added
// once, not once per version
export const GameStack: Story = {
  parameters: { capture: { html: gameStack, walkthrough: vivaPinata } satisfies CapturedManagePage },
  beforeEach: () => answerFetches(vivaPinata.pages)
};

// The preview read, the game's achievements page not yet: only the games and gamers are linked so far
export const AchievementsStillLoading: Story = {
  argTypes: onOnly,
  beforeEach: [answerPages, withholdPage('/game/Asdivine-Dios/achievements', 'never')]
};

// The preview couldn't be read: the tables stay as the site drew them
export const PreviewUnreadable: Story = {
  argTypes: onOnly,
  beforeEach: withholdPage('/staff/walkthrough/walkthroughpreview.aspx', 'error')
};
