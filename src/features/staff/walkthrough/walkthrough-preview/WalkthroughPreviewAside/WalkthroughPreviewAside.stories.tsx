import {
  answerFromCaptures,
  area86,
  choice,
  eachRun,
  forgetCaptures,
  markStaffPage,
  readCapturedPreview,
  siteMarkup,
  toggle,
  xboxApps
} from '@ta-x-storybook';
import pagePreview from '@ta-x-test-views/staff-walkthrough-page-preview/area-86-in-progress-page.html?raw';
import walkthroughPreview from '@ta-x-test-views/staff-walkthrough-preview/area-86-in-progress-whole-page.html?raw';
import { fn } from 'storybook/test';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { PreviewAside } from '../PreviewAside';

import { type WalkthroughPreview, WalkthroughPreviewAside } from './WalkthroughPreviewAside';

// Which preview the side column is on, each with its captured main column (Area 86's, In progress)
const previews = { walkthrough: walkthroughPreview, page: pagePreview };

type Preview = keyof typeof previews;

// The walkthroughs the side column can be filled from, and the page of each being previewed on a page's preview
const walkthroughs = {
  inProgress: { captured: area86, pageId: '29278' },
  published: { captured: xboxApps, pageId: '7876' }
} as const;

type Walkthrough = keyof typeof walkthroughs;

const walkthroughLabels: Record<Walkthrough, string> = {
  inProgress: 'Area 86, In progress: each achievement linked to the preview of its page',
  published: "Xbox Apps That Don't Need A WT, Published: each achievement linked to its place in the walkthrough"
};

const sideColumns = {
  filled: 'Filled: the thanks and achievements, and on a page preview the pages above, the one previewed not a link',
  lookingUp: 'Looking the walkthrough up',
  asking: `Asking for the walkthrough: ${area86.walkthroughId} or ${xboxApps.walkthroughId} typed in and saved fills it`,
  notFound: "Asking again, as the id typed in wasn't found"
} as const;

interface Args {
  preview: Preview;
  sideColumn: keyof typeof sideColumns;
  walkthrough: Walkthrough;
  // A walkthrough that lists none of its game's achievements yet, so the side column has no achievements section
  noAchievementsYet?: boolean;
}

// The achievements' own pictures as the placeholder, drawn the way each walkthrough's are: from a sprite sheet (the
// placeholder repeats down it) or as an image
const placeholder = '/images/placeholder/thumb-ta.svg';
const withPlaceholders = (read: WalkthroughPreview): WalkthroughPreview => ({
  ...read,
  achievements: read.achievements.map((achievement) => ({
    ...achievement,
    ...(achievement.icon ? { icon: { ...achievement.icon, sprite: placeholder } } : { src: placeholder })
  }))
});

const SideColumn = ({ sideColumn, noAchievementsYet, read }: Args & { read?: WalkthroughPreview }) => {
  // The feature's own, which asks for the walkthrough here, as Storybook's address isn't a preview's
  if (sideColumn === 'asking') {
    return <PreviewAside />;
  }

  return sideColumn === 'filled' && read ? (
    <WalkthroughPreviewAside
      status="loaded"
      walkthrough={{ ...withPlaceholders(read), ...(noAchievementsYet && { achievements: [] }) }}
      onSave={fn(async () => undefined)}
    />
  ) : (
    <WalkthroughPreviewAside
      status={sideColumn === 'notFound' ? 'ask' : 'loading'}
      notFound={sideColumn === 'notFound'}
      onSave={fn(async () => undefined)}
    />
  );
};

// Both walkthroughs' pages answered from their captures while the story shows, for the ids typed in, the cache and
// remembered pages cleared before and after
const answering = async () => {
  const forget = () => Promise.all([forgetCaptures(area86), forgetCaptures(xboxApps)]);
  await forget();
  const putArea86Back = answerFromCaptures(area86);
  const putXboxAppsBack = answerFromCaptures(xboxApps);

  return async () => {
    putXboxAppsBack();
    putArea86Back();
    await forget();
  };
};

// A walkthrough's or one of its pages' preview, whole: the main column the site renders and the side column we fill
// (populate-aside-content mounts it in the aside)
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Preview/WalkthroughPreview',
  beforeEach: [markStaffPage, eachRun(answering)],
  loaders: [
    async ({ args }) => {
      // Storybook leaves out an arg whose control is hidden
      const { captured, pageId } = walkthroughs[(args.walkthrough as Walkthrough | undefined) ?? 'inProgress'];
      return { read: await readCapturedPreview(captured, args.preview === 'page' ? pageId : undefined) };
    }
  ],
  render: (args, { loaded }) => (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: siteMarkup(previews[args.preview], 'main') }} />
      <aside>
        <SideColumn {...args} read={loaded.read as WalkthroughPreview | undefined} />
      </aside>
    </div>
  ),
  args: { preview: 'walkthrough', sideColumn: 'filled', walkthrough: 'inProgress', noAchievementsYet: false },
  parameters: { sitePage: ({ preview }: Args) => previews[preview] },
  argTypes: {
    preview: choice('Page', 'Page', {
      walkthrough: "A whole walkthrough's preview (Area 86)",
      page: "One of its pages' preview"
    }),
    sideColumn: choice('State', 'Side column', sideColumns),
    walkthrough: choice('State', 'Filled from', walkthroughLabels, { arg: 'sideColumn', eq: 'filled' }),
    noAchievementsYet: toggle('State', 'The walkthrough has no achievements yet', { arg: 'sideColumn', eq: 'filled' })
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WholePage: Story = {};
