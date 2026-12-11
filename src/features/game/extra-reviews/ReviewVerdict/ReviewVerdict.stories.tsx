import { reviewPages, type ReviewPage } from '@ta-x-storybook';
import { AskLoader } from '@ta-x-ui';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { TabbedSection } from '../../shared';
import styles from '../styles';

import { ReviewVerdict } from './ReviewVerdict';

type StoryArgs = { page: ReviewPage };

// At the top of the site's tab in the Reviews tab's Extra Reviews section, as ExtraReviews shows it (in a loaded ask
// loader, above the linked pages). The review page comes from its control: a staff review, a players' reviews page, or
// a page with no review
const meta = {
  title: 'Game/Extra Reviews/ReviewVerdict',
  render: ({ page }: StoryArgs) => {
    const { site, link } = reviewPages[page];

    return (
      <div class="main middle">
        <main />
        <aside>
          <TabbedSection
            class={styles.extraReviews}
            selected={site.id}
            onSelect={() => undefined}
            tabs={[
              {
                id: site.id,
                label: site.label,
                content: (
                  <AskLoader status="loaded">
                    <div class={styles.extraReviewsPanel}>
                      <ReviewVerdict site={site} link={link} />
                    </div>
                  </AskLoader>
                )
              }
            ]}
          />
        </aside>
      </div>
    );
  },
  args: { page: 'xboxAchievementsGta6' },
  argTypes: { page: { control: 'select', options: Object.keys(reviewPages) } }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

// The staff's verdict, its score and the community's beside it, and its sub-scores
export const StaffReview: Story = {};

// An old staff review: no verdict or sub-scores
export const OldStaffReview: Story = { args: { page: 'playstationTrophiesOldReview' } };

// The players' average, how many rated and reviewed it, and the ratings breakdown
export const PlayersReviews: Story = { args: { page: 'gamertagNationGtaVi' } };

// Rated, but no one has written a review
export const RatedNotReviewed: Story = { args: { page: 'gamertagNationRatedNotReviewed' } };

// No one has rated it: no ring
export const NotRated: Story = { args: { page: 'gamertagNationNotRated' } };

// The site has no review at the linked page
export const NotFound: Story = { args: { page: 'xboxAchievementsNotFound' } };
