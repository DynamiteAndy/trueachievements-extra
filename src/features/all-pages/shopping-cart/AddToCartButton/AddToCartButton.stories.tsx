import { choice, siteMarkup, siteMenus, startAt, toggle, withSiteMenuCss } from '@ta-x-storybook';
import purchaseOptions from '@ta-x-test-views/game-achievements/tunic-purchase-options.html?raw';
import pricePage from '@ta-x-test-views/game-price/on-sale.html?raw';
import saleArticle from '@ta-x-test-views/sale-article/xbox-countdown-sale-2026.html?raw';
import xboxSales from '@ta-x-test-views/xbox-sales/sale-list-with-hot-content.html?raw';
import hot from '@ta-x-test-views/xbox-store/hot-list.html?raw';
import latest from '@ta-x-test-views/xbox-store/latest-list.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { addButtons } from '../add-buttons';
import { findBuyRows } from '../buy-rows';
import { addToCart, clearCart } from '../cart';

const pages = {
  xboxSales: { page: xboxSales, address: '/products/xbox-sales', label: 'Xbox Sales, with the Hot Content box' },
  latest: { page: withSiteMenuCss(latest), address: '/products/latest', label: 'Latest Products' },
  hot: { page: hot, address: '/products/hot', label: 'Hot Content, one of them with no price' },
  saleArticle: { page: saleArticle, address: '/news/xbox-countdown-sale-2026', label: 'A sale article' },
  pricePage: { page: pricePage, address: '/game/Rebel-Galaxy/price', label: 'A game on sale, on its price page' },
  purchaseOptions: {
    page: purchaseOptions,
    address: '/game/TUNIC/achievements',
    label: "A game's Purchase Options box"
  }
} as const;

interface Args {
  page: keyof typeof pages;
  inBasket: boolean;
}

// A captured page with an add button beside each price, as the shopping cart's start puts them there. The cart itself
// isn't started, so adding an item asks the site for nothing
const OnPage = ({ page, inBasket }: Args) => {
  const main = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stop = new AbortController();
    const stopMenus = main.current ? siteMenus(main.current) : undefined;
    // The View and Filter dropdown was captured open on Xbox Sales, over the prices: a click closes it
    main.current?.querySelector<HTMLElement>('#btnContentListFilter.dropped')?.click();
    // Once the render is over: a control change remounts the story inside one, where unmounting the buttons breaks it
    const running = Promise.resolve().then(() =>
      startAt(pages[page].address, () => {
        if (inBasket && main.current) {
          findBuyRows(main.current)
            .slice(0, 1)
            .forEach(({ seed }) => addToCart(seed));
        }

        return addButtons(stop.signal);
      })
    );

    return () => {
      stopMenus?.();
      void running.then(() => {
        stop.abort();
        clearCart();
      });
    };
  }, [page, inBasket]);

  return <div ref={main} class="main middle" dangerouslySetInnerHTML={{ __html: siteMarkup(pages[page].page) }} />;
};

const meta = {
  title: 'All Pages/Shopping Cart/AddToCartButton',
  render: (args) => <OnPage key={JSON.stringify(args)} {...args} />,
  parameters: { sitePage: ({ page }: Args) => pages[page].page },
  args: { page: 'xboxSales', inBasket: true },
  argTypes: {
    page: choice('Page', 'Page', Object.fromEntries(Object.entries(pages).map(([key, { label }]) => [key, label]))),
    inBasket: toggle('State', 'The first in the basket')
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BesideThePrices: Story = {};
