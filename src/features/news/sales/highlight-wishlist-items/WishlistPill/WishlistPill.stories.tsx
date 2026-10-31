import { memoizedFetches } from '@ta-x-fetch';
import { settings } from '@ta-x-storage';
import { answerFetches, settingsOn, siteMarkup } from '@ta-x-storybook';
import wishlistOnSale from '@ta-x-test-views/gamer-wishlist/on-sale.html?raw';
import bundlesArticle from '@ta-x-test-views/sale-article/black-friday-wishlist-bundles.html?raw';
import gamesArticle from '@ta-x-test-views/sale-article/black-friday-wishlist-games.html?raw';
import ownedPicks from '@ta-x-test-views/sale-article/owned-picks.html?raw';
import { useLayoutEffect } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startHighlightWishlistItems from '..';
import { wishlistOnSaleSuffix, wishlistOnSaleUrl } from '../wishlist';

import { WishlistPill } from './WishlistPill';

const { highlightWishlistItems, highlightBundlesContainingWishlistItems } = settings.news.sales;

// The signed-in header's gamer link, from the live capture the owned items fixture has (the articles are server HTML,
// signed out): the feature reads the gamer's page from it
const headerNav = siteMarkup(ownedPicks, 'nav');
const gamerPage =
  new DOMParser().parseFromString(ownedPicks, 'text/html').querySelector('nav a.gamer-page')?.getAttribute('href') ??
  '';
// What the feature fetches for that gamer: the link's address as the page reads it
const wishlistAddress = wishlistOnSaleUrl(new URL(gamerPage, window.location.href).href);

// A captured sale article's tables in the page's main column, under the site's header with its gamer link, with the
// feature started on them as the sale article starts it
const OnSaleArticle = ({ article }: { article: string }) => {
  useLayoutEffect(() => startHighlightWishlistItems(), []);

  return (
    <>
      <header>
        <nav dangerouslySetInnerHTML={{ __html: headerNav }} />
      </header>
      <div class="main middle">
        <main dangerouslySetInnerHTML={{ __html: siteMarkup(article, 'main') }} />
      </div>
    </>
  );
};

// Signed in (the site's GamerID cookie), with the gamer's wishlist answered from its captured page; both put back
// after, and what the feature cached of the wishlist dropped
const signedInWithWishlist = (): (() => Promise<void>) => {
  document.cookie = 'GamerID=story; path=/';
  const putFetchBack = answerFetches({ [wishlistAddress]: wishlistOnSale });

  return async () => {
    putFetchBack();
    document.cookie = 'GamerID=; path=/; max-age=0';
    await memoizedFetches.delete(`${wishlistAddress}${wishlistOnSaleSuffix}`).catch(() => undefined);
  };
};

const meta = {
  title: 'News/Sales/Highlight Wishlist Items/WishlistPill',
  component: WishlistPill,
  render: (_args, { parameters }) => <OnSaleArticle article={String(parameters.article ?? gamesArticle)} />,
  beforeEach: [settingsOn(highlightWishlistItems), signedInWithWishlist]
} satisfies Meta;

export default meta;

// The feature mounts it and gives its props, so its stories take no args
type Story = StoryObj;

// The Black Friday games sale: the wishlisted games labelled
export const WishlistItem: Story = {};

// The Black Friday bundles sale, with Include Bundles With Wishlist Items on: the editions and bundles of wishlisted
// games labelled
export const ContainingWishlistItem: Story = {
  parameters: { article: bundlesArticle },
  beforeEach: settingsOn(highlightBundlesContainingWishlistItems)
};
