import { reviewPages, siteMarkup, type ReviewPage } from '@ta-x-storybook';
import noReviewsPage from '@ta-x-test-views/game-reviews/no-reviews.html?raw';
import withReviewsPage from '@ta-x-test-views/game-reviews/official-and-user-reviews.html?raw';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { SitePosts, useShownPosts } from '../shared';

import { copiedReviewPost, reviewList } from './review-posts';

// GTA VI's Reviews tab, with the site's official review and a user review; and a game's with no reviews yet
const pages = { withReviews: siteMarkup(withReviewsPage), noReviews: siteMarkup(noReviewsPage) };

type StoryArgs = { page: ReviewPage; trueAchievementsReviews: boolean };

// A review page's copied reviews, one at a time as ExtraReviews shows them (SiteSection draws them through these): a
// staff review, or each player's on a players' reviews page, with the site's pagination when there are several
const Copied = ({ page, holder }: { page: ReviewPage; holder: HTMLElement }) => {
  const { site, link } = reviewPages[page];
  const players = link.review?.kind === 'players' ? link.review.reviews : [];
  const posts =
    players.length > 0 ? players.map((player) => copiedReviewPost(site, link, player)) : [copiedReviewPost(site, link)];

  return (
    <SitePosts
      sites={[{ id: site.id, label: site.label, posts: posts.flatMap((post) => post ?? []) }]}
      noun="review"
      placeList={() => reviewList(holder)}
      shownPosts={useShownPosts()}
    />
  );
};

// The Reviews tab's main column as the site serves it, then the copied review at the top of its reviews' holder. The
// review page comes from its control, and whether the game has reviews on TrueAchievements (without, the copy makes
// the site's review list, above its notice)
const Reviews = ({ page, trueAchievementsReviews }: StoryArgs) => {
  const main = useRef<HTMLDivElement>(null);
  const [holder, setHolder] = useState<HTMLElement | null>(null);
  const markup = trueAchievementsReviews ? pages.withReviews : pages.noReviews;

  useLayoutEffect(() => {
    setHolder(main.current?.querySelector<HTMLElement>('.game-review-holder') ?? null);
  }, [markup]);

  return (
    <>
      <div ref={main} class="main middle" dangerouslySetInnerHTML={{ __html: markup }} />
      {holder && <Copied key={`${page}-${markup.length}`} page={page} holder={holder} />}
    </>
  );
};

const meta = {
  title: 'Game/Extra Reviews/ReviewPost',
  render: (args: StoryArgs) => <Reviews {...args} />,
  args: { page: 'xboxAchievementsGta6', trueAchievementsReviews: true } as StoryArgs,
  argTypes: {
    page: {
      control: 'select',
      // The pages with a review to copy, as ExtraReviews copies them
      options: (Object.keys(reviewPages) as ReviewPage[]).filter((page) => {
        const { review } = reviewPages[page].link;
        return review?.kind === 'staff' || (review?.kind === 'players' && review.reviews.length > 0);
      })
    }
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

// A staff review: its author and date, and its whole text
export const StaffReview: Story = {};

// A players' reviews page: each player's review shortened, with its rating, its votes and comments, and the site's
// pagination through them
export const PlayersReviews: Story = { args: { page: 'gamertagNationGears' } };

// No reviews on TrueAchievements yet: the copy makes the site's review list
export const NoTrueAchievementsReviews: Story = { args: { trueAchievementsReviews: false } };
