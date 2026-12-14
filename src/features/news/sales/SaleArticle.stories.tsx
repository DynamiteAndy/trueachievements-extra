import { memoizedFetches } from '@ta-x-fetch';
import { callAll } from '@ta-x-lib';
import { settings } from '@ta-x-storage';
import { answerFetches, choice, eachRun, settingToggle, settingArgs, siteMarkup, toggle } from '@ta-x-storybook';
import wishlistOnSale from '@ta-x-test-views/gamer-wishlist/countdown-sale.html?raw';
import ownedPicks from '@ta-x-test-views/sale-article/owned-picks.html?raw';
import bundlesArticle from '@ta-x-test-views/sale-article/xbox-countdown-sale-2026-bundles.html?raw';
import gamesArticle from '@ta-x-test-views/sale-article/xbox-countdown-sale-2026.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startCollapsibleGroups from './collapsible-groups';
import startHideItems from './hide-items';
import startHighlightWishlistItems from './highlight-wishlist-items';
import { wishlistOnSaleSuffix, wishlistOnSaleUrl } from './highlight-wishlist-items/wishlist';

const { sales } = settings.news;

// The signed-in header's gamer link, from the live capture the owned items fixture has (the articles keep only their
// main column): the features read the gamer's page from it
const headerNav = siteMarkup(ownedPicks, 'nav');
const gamerPage =
  new DOMParser().parseFromString(ownedPicks, 'text/html').querySelector('nav a.gamer-page')?.getAttribute('href') ??
  '';
const wishlistAddress = wishlistOnSaleUrl(new URL(gamerPage, window.location.href).href);
const gamesListPath = `${new URL(gamerPage, window.location.href).pathname}/games`;

// The gamer's games list as the site answers it, holding two of the Countdown Sale's games: the captured list has none
// of them
const ownedGames = `<div id="oGamerGamesList"><table>${['Alan-Wake', '7-Days-to-Die']
  .map((game) => `<tr><td class="smallgame"><a href="/game/${game}/achievements">${game}</a></td></tr>`)
  .join('')}</table></div>`;

// The captured articles: the Xbox Countdown Sale's games and bundles, in groups by console
const articles = {
  games: { page: gamesArticle, label: 'Countdown Sale games: five wishlisted, two owned, two unobtainable' },
  bundles: { page: bundlesArticle, label: 'Countdown Sale bundles, some holding wishlisted games' }
} as const;

interface Args {
  sale: keyof typeof articles;
  collapsibleGroups: boolean;
  // Each optional one is offered only where it does something (Storybook leaves out an arg whose control is hidden)
  groupsOpen?: boolean;
  highlightWishlistItems: boolean;
  includeBundles?: boolean;
  hideOwnedItems?: boolean;
  hideUnobtainableItems?: boolean;
}

// The article's main column under the site's header with its gamer link, with the features started on its tables as the
// sale article starts them
const OnSaleArticle = ({ sale, groupsOpen = true }: Pick<Args, 'sale' | 'groupsOpen'>) => {
  const main = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    // Started and stopped once the render is over: a control change remounts the story inside one, where stopping them
    // breaks it ("Cycle detected")
    const running = Promise.resolve().then(() => {
      const stops = [startHideItems(), startHighlightWishlistItems(), startCollapsibleGroups()];
      if (!groupsOpen) {
        main.current
          ?.querySelectorAll<HTMLElement>('.ta-x-accordion[aria-expanded="true"]')
          .forEach((header) => header.click());
      }

      return stops;
    });

    return () => void running.then(callAll);
  }, [groupsOpen]);

  return (
    <>
      <header>
        <nav dangerouslySetInnerHTML={{ __html: headerNav }} />
      </header>
      <div class="main middle">
        <main ref={main} dangerouslySetInnerHTML={{ __html: siteMarkup(articles[sale].page, 'main') }} />
      </div>
    </>
  );
};

const forgetWishlist = (): Promise<void> =>
  memoizedFetches.delete(`${wishlistAddress}${wishlistOnSaleSuffix}`).catch(() => undefined);

// Signed in (the site's GamerID cookie), with the gamer's wishlist and games answered; put back after, and what the
// feature cached of the wishlist dropped, before too: the cache outlives a reload, which runs no story's put back
const signedIn = async (): Promise<() => Promise<void>> => {
  await forgetWishlist();
  document.cookie = 'GamerID=story; path=/';
  const putFetchBack = answerFetches({
    [wishlistAddress]: wishlistOnSale,
    [gamesListPath]: ownedGames
  });

  return async () => {
    putFetchBack();
    document.cookie = 'GamerID=; path=/; max-age=0';
    await forgetWishlist();
  };
};

const fromArgs = settingArgs({
  collapsibleGroups: sales.collapsibleGroups,
  highlightWishlistItems: sales.highlightWishlistItems,
  includeBundles: sales.highlightBundlesContainingWishlistItems,
  hideOwnedItems: sales.hideOwnedItems,
  hideUnobtainableItems: sales.hideUnobtainableItems
});

const meta = {
  title: 'News/Sales/SaleArticle',
  render: ({ sale, groupsOpen, ...others }: Args) => (
    <OnSaleArticle key={JSON.stringify([sale, groupsOpen, others])} sale={sale} groupsOpen={groupsOpen} />
  ),
  args: {
    sale: 'games',
    collapsibleGroups: true,
    groupsOpen: true,
    highlightWishlistItems: true,
    includeBundles: true,
    hideOwnedItems: false,
    hideUnobtainableItems: false
  } as Args,
  argTypes: {
    sale: choice('Page', 'Page', Object.fromEntries(Object.entries(articles).map(([key, { label }]) => [key, label]))),
    collapsibleGroups: settingToggle('Collapsible Groups'),
    highlightWishlistItems: settingToggle('Highlight Wishlist Items'),
    includeBundles: settingToggle('Include Bundles With Wishlist Items', { arg: 'sale', eq: 'bundles' }),
    hideOwnedItems: settingToggle('Hide Owned Items', { arg: 'sale', eq: 'games' }),
    hideUnobtainableItems: settingToggle('Hide Unobtainable Items', { arg: 'sale', eq: 'games' }),
    groupsOpen: toggle('State', 'Groups opened', { arg: 'collapsibleGroups', truthy: true })
  },
  // The chosen article's site CSS, as captured with our components on it
  parameters: { sitePage: ({ sale }: Args) => articles[sale].page },
  decorators: [fromArgs.decorator],
  beforeEach: [eachRun(signedIn), fromArgs.beforeEach]
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// Each sale feature as its setting: a header per console that opens and closes its table, a label on wishlisted games
// and (with bundles included) the bundles holding them, and a row in place of each owned or unobtainable item, whose
// eye shows it again
export const OnTheArticle: Story = {};
