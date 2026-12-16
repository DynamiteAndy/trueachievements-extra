import { blud, markStaffPage, readCapturedPreview } from '@ta-x-storybook';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import type { WalkthroughPagesSectionProps } from '../WalkthroughPagesSection';

import { WalkthroughSummaryRow } from './WalkthroughSummaryRow';

// The first row of the page index's table (WalkthroughPagesSection), its section's header left out (that section's
// story shows it), with #BLUD's id and name as the feature reads them from its manage page
const meta = {
  title: 'Staff/Walkthrough/Walkthrough Preview/WalkthroughSummaryRow',
  beforeEach: markStaffPage,
  loaders: [async () => ({ pages: (await readCapturedPreview(blud, '26660')).pages })],
  render: (_args, { loaded }) => {
    const pages = loaded.pages as WalkthroughPagesSectionProps | null;

    return (
      <div class="main middle">
        <main />
        <aside>
          <section class="purple page-index">
            <article>
              <table class="wt-pl">
                <tbody>
                  {pages && (
                    <WalkthroughSummaryRow
                      walkthroughId={pages.walkthroughId}
                      walkthroughName={pages.walkthroughName}
                    />
                  )}
                </tbody>
              </table>
            </article>
          </section>
        </aside>
      </div>
    );
  }
} satisfies Meta<Record<string, never>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
