import { memoizedFetches } from '@ta-x-fetch';
import { callAll } from '@ta-x-lib';
import { settings } from '@ta-x-storage';
import { answerFetches, eachRun, settingArgs, settingToggle, siteMarkup, siteMenus, startAt } from '@ta-x-storybook';
import ownedPicks from '@ta-x-test-views/sale-article/owned-picks.html?raw';
import saleList from '@ta-x-test-views/xbox-sales/sale-list-with-hot-content.html?raw';
import { wishlistIdsSuffix, wishlistOnSaleUrl } from '@ta-x-ui';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import startHighlightWishlistItems from './highlight-wishlist-items';
import startMyWishlistOnly from './my-wishlist-only';

const { products } = settings;

// The signed-in header's gamer link, which the labels read the gamer's page from: the list's capture has no header
const headerNav = siteMarkup(ownedPicks, 'nav');
const gamerPage =
  new DOMParser().parseFromString(ownedPicks, 'text/html').querySelector('nav a.gamer-page')?.getAttribute('href') ??
  '';
const wishlistAddress = wishlistOnSaleUrl(new URL(gamerPage, window.location.href).href);

// The buy link of a product in the captured list, by its name
const buyLinkOf = (name: string): string => {
  const list = new DOMParser().parseFromString(saleList, 'text/html');
  const row = [...list.querySelectorAll('#oContentList tr.top-line')].find((line) => line.textContent.includes(name));

  return row?.querySelector('a[href*="/ext?"]')?.outerHTML ?? '';
};

// The gamer's wishlist as the site answers it, holding a game of the list and one that's in its bundle: the captured
// wishlists have none of them
const wishlist = `<div class="wl-item"><div class="wl-head"><div class="wl-price">${buyLinkOf('#IDARB')}</div></div></div>
  <div class="wl-item"><div class="wl-row"><span class="wl-pill bundle">Bundle</span>
  <div class="wl-cost">${buyLinkOf('#CouchClash Bundle')}</div></div></div>`;
const wishlisted = ['#IDARB', '#CouchClash Bundle'];

// The site's reload of its list with the filters as they stand, which here leaves the wishlist's products or shows all
const filterList = (): void => {
  const only = document.querySelector<HTMLInputElement>('#txtMyWishListOnly')?.value === 'True';
  let shown = true;

  document.querySelectorAll<HTMLElement>('#oContentList tr:has(td)').forEach((row) => {
    if (row.matches('.top-line')) {
      shown = !only || wishlisted.some((name) => row.textContent.includes(name));
    }
    row.style.display = shown ? '' : 'none';
  });
};

interface Args {
  highlightWishlistItems: boolean;
  // Offered only where it does something
  includeBundles?: boolean;
  myWishlistOnly: boolean;
}

// The captured list with its View and Filter dropdown, which its button opens and closes, and the features started on it
// as the page starts them
const OnXboxSales = ({ myWishlistOnly }: Pick<Args, 'myWishlistOnly'>) => {
  const main = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stopMenus = main.current ? siteMenus(main.current) : undefined;
    // Captured open, over the list's prices, so it starts open only for its checkbox: a click closes it
    if (!myWishlistOnly) {
      main.current?.querySelector<HTMLElement>('#btnContentListFilter')?.click();
    }

    // Started and stopped once the render is over: a control change remounts the story inside one, where stopping them
    // breaks it ("Cycle detected")
    const running = Promise.resolve().then(() =>
      startAt('/products/xbox-sales', () => Promise.all([startHighlightWishlistItems(), startMyWishlistOnly()]))
    );

    return () => {
      stopMenus?.();
      void running.then(callAll);
    };
  }, [myWishlistOnly]);

  return (
    <>
      <header>
        <nav dangerouslySetInnerHTML={{ __html: headerNav }} />
      </header>
      <div ref={main} class="main middle" dangerouslySetInnerHTML={{ __html: siteMarkup(saleList) }} />
    </>
  );
};

const forgetWishlist = (): Promise<void> =>
  memoizedFetches.delete(`${wishlistAddress}${wishlistIdsSuffix}`).catch(() => undefined);

// Signed in (the site's GamerID cookie), with the gamer's wishlist answered and the site's script for its list; put back
// after, and what the feature cached of the wishlist dropped, before too: the cache outlives a reload
const signedIn = async (): Promise<() => Promise<void>> => {
  await forgetWishlist();
  document.cookie = 'GamerID=story; path=/';
  Object.assign(window, { AJAXList: { FilterList: filterList } });
  const putFetchBack = answerFetches({ [wishlistAddress]: wishlist });

  return async () => {
    putFetchBack();
    Reflect.deleteProperty(window, 'AJAXList');
    document.cookie = 'GamerID=; path=/; max-age=0';
    await forgetWishlist();
  };
};

const fromArgs = settingArgs({
  highlightWishlistItems: products.highlightWishlistItems,
  includeBundles: products.highlightBundlesContainingWishlistItems,
  myWishlistOnly: products.myWishlistOnly
});

const meta = {
  title: 'Products/XboxSales',
  render: (args) => <OnXboxSales key={JSON.stringify(args)} myWishlistOnly={args.myWishlistOnly} />,
  parameters: { sitePage: saleList },
  args: { highlightWishlistItems: true, includeBundles: true, myWishlistOnly: true },
  argTypes: {
    highlightWishlistItems: settingToggle('Highlight Wishlist Items'),
    includeBundles: settingToggle('Include Bundles With Wishlist Items', {
      arg: 'highlightWishlistItems',
      truthy: true
    }),
    myWishlistOnly: settingToggle('My Wishlist Only')
  },
  decorators: [fromArgs.decorator],
  beforeEach: [eachRun(signedIn), fromArgs.beforeEach]
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

// A label on the wishlisted game and on the bundle holding one, and the dropdown's checkbox, which leaves only those two
export const OnTheList: Story = {};
