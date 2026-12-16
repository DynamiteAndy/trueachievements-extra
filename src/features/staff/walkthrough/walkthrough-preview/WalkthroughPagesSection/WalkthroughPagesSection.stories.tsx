import { blud, type CapturedWalkthrough, markStaffPage, readCapturedPreview, xboxApps } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { WalkthroughPagesSection, type WalkthroughPagesSectionProps } from './WalkthroughPagesSection';

// The walkthrough's pages as the feature reads them from its captured pages, on the preview of `pageId`
const pagesOf = (walkthrough: CapturedWalkthrough, pageId: string) => async () => ({
  pages: (await readCapturedPreview(walkthrough, pageId)).pages
});

// At the top of a page preview's side column, as WalkthroughPreviewAside shows it
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Preview/WalkthroughPagesSection',
  beforeEach: markStaffPage,
  render: (_args, { loaded }) => {
    const pages = loaded.pages as WalkthroughPagesSectionProps | null;

    return (
      <div class="main middle">
        <main />
        <aside>{pages && <WalkthroughPagesSection {...pages} />}</aside>
      </div>
    );
  }
} satisfies Meta<Record<string, never>>;

export default meta;

type Story = StoryObj<typeof meta>;

// #BLUD's page 3 (Intro), its pages read from its manage page
export const InProgress: Story = { loaders: [pagesOf(blud, '26660')] };

// Xbox Apps That Don't Need A WT's page 2 (Microsoft Store), its pages read from its preview
export const Published: Story = { loaders: [pagesOf(xboxApps, '7876')] };
