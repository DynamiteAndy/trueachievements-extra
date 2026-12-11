import { mount } from '@ta-x-page';
import { siteUrl } from '@ta-x-site';
import { markStaffPage, siteMarkup } from '@ta-x-storybook';
import achievementsPage from '@ta-x-test-views/game-achievements/asdivine-dios.html?raw';
import vivaPinataGfwlAchievements from '@ta-x-test-views/game-achievements/viva-pinata-gfwl.html?raw';
import vivaPinataAchievements from '@ta-x-test-views/game-achievements/viva-pinata.html?raw';
import gameStack from '@ta-x-test-views/staff-manage-walkthrough/game-stack.html?raw';
import walkthroughSelected from '@ta-x-test-views/staff-manage-walkthrough/walkthrough-selected.html?raw';
import gameStackPreview from '@ta-x-test-views/staff-walkthrough-preview/game-stack.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { nameKey } from '../../shared';

import { ManageWalkthroughAchievementRow } from './ManageWalkthroughAchievementRow';

type Props = ComponentProps<typeof ManageWalkthroughAchievementRow>;

const parse = (html: string): Document => new DOMParser().parseFromString(html, 'text/html');

// A captured walkthrough's game's achievements (from its captured achievements page) that its captured manage page
// doesn't list, which the table links add
const missingFrom = (managePage: string, gameAchievementsPage: string) => {
  const listed = new Set(
    [...parse(managePage).querySelectorAll('#scrolllstWalkthroughAchievementID .c1')].map((cell) =>
      nameKey(cell.textContent)
    )
  );
  return [...parse(gameAchievementsPage).querySelectorAll<HTMLAnchorElement>('main ul.ach-panels li a.title')]
    .filter((link) => !listed.has(nameKey(link.textContent)))
    .map((link) => ({ name: link.textContent.trim(), href: new URL(link.getAttribute('href') ?? '', siteUrl).href }));
};

const missing = missingFrom(walkthroughSelected, achievementsPage);

// Walkthrough 616, a game stack: the achievement it doesn't list, on its Xbox 360 version's page and its GFWL one's
const [stackMissing] = missingFrom(gameStack, vivaPinataAchievements);
const [, gfwlGame] = parse(gameStackPreview).querySelectorAll('.games a.gamelink');
const gfwlLink = [...parse(vivaPinataGfwlAchievements).querySelectorAll('main ul.ach-panels li a.title')].find(
  (link) => nameKey(link.textContent) === nameKey(stackMissing.name)
);

// The captured manage page's achievements list, the row added after the site's, where the table links add it
const InAchievementsList = ({ managePage, ...props }: Props & { managePage: string }) => {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = page.current;
    if (!element) {
      return undefined;
    }

    element.replaceChildren(document.createRange().createContextualFragment(siteMarkup(managePage, 'body')));
    const rows = element.querySelector('#scrolllstWalkthroughAchievementID tbody');
    return rows ? mount(<ManageWalkthroughAchievementRow {...props} />, rows).unmount : undefined;
  }, [managePage, props]);

  // In the page's main column, as the staff pages hold their .admin-page
  return (
    <div class="main middle">
      <main ref={page} />
    </div>
  );
};

const meta = {
  title: 'Staff/Walkthrough/Manage Walkthrough/ManageWalkthroughAchievementRow',
  component: ManageWalkthroughAchievementRow,
  render: (props, { parameters }) => (
    <InAchievementsList {...props} managePage={(parameters.managePage as string | undefined) ?? walkthroughSelected} />
  ),
  args: missing[0] ?? { name: '', href: '' },
  beforeEach: markStaffPage
} satisfies Meta<Props>;

export default meta;

type Story = StoryObj<typeof meta>;

// An achievement no page covers yet: linked, with no page number
export const NotOnAPage: Story = {};

// On a game stack (walkthrough 616): named with its first version and linked to it, then its other version's link in
// brackets after a comma, "Challenger (X360), (GFWL)"
export const WithOtherVersions: Story = {
  args: {
    ...stackMissing,
    label: 'X360',
    others: [
      {
        label: 'GFWL',
        game: gfwlGame?.textContent.trim() ?? '',
        href: new URL(gfwlLink?.getAttribute('href') ?? '', siteUrl).href
      }
    ]
  },
  parameters: { managePage: gameStack }
};
