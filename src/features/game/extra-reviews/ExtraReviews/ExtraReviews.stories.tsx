import { callAll } from '@ta-x-lib';
import { mount } from '@ta-x-page';
import { settings } from '@ta-x-storage';
import {
  addressWhileHandling,
  fakeImportTabs,
  reviewPages,
  settingArgs,
  siteMarkup,
  type ReviewPage
} from '@ta-x-storybook';
import newerOfficialReviewOnlyPage from '@ta-x-test-views/game-reviews/newer-official-review-only.html?raw';
import withReviewsPage from '@ta-x-test-views/game-reviews/official-and-user-reviews.html?raw';
import officialReviewOnlyPage from '@ta-x-test-views/game-reviews/official-review-only.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { pageKey, setGuideLinks, type ReviewSiteId } from '../../shared';
import { handOverImportedReview, importedReviews } from '../imported-reviews';
import { readOfficialReview } from '../OfficialReview';
import { reviewSites } from '../review-sites';

import type { ReviewLink } from '../review-site-links';

import { ExtraReviews } from './ExtraReviews';

const { extraReviews } = settings.game;

// The Reviews tabs, each with its game's name as its address has it, which the section reads when a link is added or
// removed
const pages = {
  // GTA VI's: the site's official review (its side column's Official Site Review) and a user review
  gta6: { html: siteMarkup(withReviewsPage), game: 'Grand-Theft-Auto-VI' },
  // Adventure Time's: an older official review, shown in full in the main column with no Official Site Review beside it
  adventureTime: {
    html: siteMarkup(officialReviewOnlyPage),
    game: 'Adventure-Time-Explore-the-Dungeon-Because-IDK'
  },
  // STAGE TOUR's: a newer official review (a Summary and a ring that isn't full), likewise only in the main column
  stageTour: { html: siteMarkup(newerOfficialReviewOnlyPage), game: 'STAGE-TOUR' }
};

interface StoryArgs {
  page: keyof typeof pages;
  showXboxAchievementsReviews: boolean;
  showPlaystationTrophiesReviews: boolean;
  showGamertagNationReviews: boolean;
  // The review pages the game links, each read
  linked: ReviewPage[];
  // Whether the review tab an import opens hands its review over, or never answers (the site wants a bot check)
  reviewTabAnswers: boolean;
}

const fromArgs = settingArgs({
  showXboxAchievementsReviews: extraReviews.showXboxAchievementsReviews,
  showPlaystationTrophiesReviews: extraReviews.showPlaystationTrophiesReviews,
  showGamertagNationReviews: extraReviews.showGamertagNationReviews
});

// Each site's linked review pages, as importReviews reads them before the section mounts
const linksOf = (linked: ReviewPage[]) =>
  Object.fromEntries(
    reviewSites.map(({ id }) => [
      id,
      linked.map((key) => reviewPages[key]).flatMap(({ site, link }) => (site.id === id ? [link] : []))
    ])
  ) as Record<ReviewSiteId, ReviewLink[]>;

// The Reviews tab as the site serves it, with the section mounted where importReviews mounts it (under the Official
// Site Review, else given the main column's official review to draw while a review is copied) and each site's
// review copied into the main column. Remounted when the page or the linked pages change
const ReviewsTab = ({ page, linked }: Pick<StoryArgs, 'page' | 'linked'>) => {
  const main = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const holder = main.current?.querySelector<HTMLElement>('.game-review-holder');
    const aside = main.current?.querySelector('aside');
    if (!holder || !aside) {
      return undefined;
    }

    const officialReview = [...aside.querySelectorAll(':scope > section')].find((section) =>
      section.querySelector('.review-score')
    );
    const root = mount(
      <ExtraReviews
        sites={reviewSites}
        initialLinks={linksOf(linked)}
        holder={holder}
        officialReview={officialReview ? undefined : readOfficialReview(holder)}
      />,
      aside,
      officialReview ? officialReview.nextSibling : aside.firstChild
    );

    return root.unmount;
  }, [page, linked]);

  return <div ref={main} class="main middle" dangerouslySetInnerHTML={{ __html: pages[page].html }} />;
};

// The game's address while the story's clicks are handled, and the review tab an import opens, with the links added
// and the reviews read put back after. The captured pages' reviews are cleared first too: IndexedDB outlives a reload,
// which runs no story's put back
const setUp = async ({ page, reviewTabAnswers }: StoryArgs): Promise<() => void> => {
  const { game } = pages[page];
  const forgetReviews = () =>
    Promise.all(Object.values(reviewPages).map(({ link }) => importedReviews.delete(pageKey(link.url))));
  await forgetReviews();

  const putAddressBack = addressWhileHandling(`/game/${game}/reviews`);
  const putTabsBack = fakeImportTabs((url) => {
    const read = Object.values(reviewPages).find(({ link }) => pageKey(link.url) === pageKey(url));

    return read?.link.review && reviewTabAnswers ? () => handOverImportedReview(url, read.link.review!) : undefined;
  });

  return () =>
    callAll([
      putTabsBack,
      putAddressBack,
      () => reviewSites.forEach(({ setting }) => setGuideLinks(setting, game, [])),
      () => void forgetReviews()
    ]);
};

// The page, the sites (each turned on shows its tab, live) and the review pages the game links come from the controls
const meta = {
  title: 'Game/Extra Reviews/ExtraReviews',
  render: ({ page, linked }: StoryArgs) => <ReviewsTab page={page} linked={linked} />,
  decorators: [fromArgs.decorator],
  beforeEach: [fromArgs.beforeEach, ({ args }) => setUp(args)],
  args: {
    page: 'gta6',
    showXboxAchievementsReviews: true,
    showPlaystationTrophiesReviews: true,
    showGamertagNationReviews: true,
    linked: ['xboxAchievementsGta6', 'playstationTrophiesGta6', 'gamertagNationGtaVi'],
    reviewTabAnswers: true
  } as StoryArgs,
  argTypes: {
    page: { control: 'select', options: Object.keys(pages) },
    linked: { control: 'check', options: Object.keys(reviewPages) }
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

// Every site on, each with GTA's review read: XboxAchievements' staff review copied above the site's own
export const AllSites: Story = {};

// Adventure Time's Reviews tab, whose official review is only in the main column: while XboxAchievements' review is
// copied, the full review is hidden and the section draws the Official Site Review above itself
export const OfficialReviewOnlyInTheMainColumn: Story = { args: { page: 'adventureTime' } };

// Gamertag Nation's tab chosen, on Gears of War: its verdict, and its players' reviews copied one at a time after
// XboxAchievements', with the site's pagination
export const GamertagNationChosen: Story = {
  args: { linked: ['xboxAchievementsGears', 'gamertagNationGears'] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: /Gamertag Nation/i }));
  }
};

// A site with several review pages linked (a game split into several on PlayStation): its reviews paged through
export const SeveralPages: Story = {
  args: {
    showXboxAchievementsReviews: false,
    showGamertagNationReviews: false,
    linked: ['playstationTrophiesGta6', 'playstationTrophiesOldReview']
  }
};

// A linked page the site has no review at, and nothing copied
export const NotFound: Story = {
  args: {
    showPlaystationTrophiesReviews: false,
    showGamertagNationReviews: false,
    linked: ['xboxAchievementsNotFound']
  }
};

// Only one site on, with nothing linked: it asks for the game's page
export const NothingLinked: Story = {
  args: { showPlaystationTrophiesReviews: false, showGamertagNationReviews: false, linked: [] }
};

const addXboxAchievementsPage: NonNullable<Story['play']> = async ({ canvas, userEvent }) => {
  await userEvent.type(
    await canvas.findByRole('textbox', { name: /XboxAchievements/i }),
    reviewPages.xboxAchievementsGta6.link.url
  );
  await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
};

// A review page added: its review read in the review tab, which hasn't answered yet
export const AddedImporting: Story = {
  args: { ...NothingLinked.args, reviewTabAnswers: false },
  play: addXboxAchievementsPage
};

// A review page added, and its review handed over by the review tab and copied
export const AddedAndImported: Story = {
  args: NothingLinked.args,
  play: addXboxAchievementsPage
};
