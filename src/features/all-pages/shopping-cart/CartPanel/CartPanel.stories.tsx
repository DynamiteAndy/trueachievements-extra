import { signal } from '@preact/signals';
import { mount } from '@ta-x-page';
import { choice, siteMarkup } from '@ta-x-storybook';
import headerSignedIn from '@ta-x-test-views/home-page/signed-in-header.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { SettingsMenuButton } from '../../settings-menu/SettingsMenuButton';
import { CartButton } from '../CartButton';
import { shoppingCartOpen } from '../shopping-cart-open';
import { bundle, cartItem, daysFrom, stats } from '../shopping-cart.spec-helpers';

import type { CartItem, LookupState } from '../types';

import { CartPanel } from './CartPanel';

const now = Date.now();
const gears = cartItem(now);
const tunic = cartItem(now, {
  storeId: 'BPKDQSSFQ9WV',
  name: 'TUNIC',
  url: '/game/Tunic/achievements',
  price: '£5.99',
  oldPrice: '£14.99',
  saleEnds: daysFrom(now, 1),
  stats: stats({
    taScore: 1530,
    achievements: 41,
    achievementsUrl: '/game/Tunic/achievements',
    baseGameOnly: true,
    completionTime: '12-15 hrs',
    rating: '3.9'
  })
});
const ended = cartItem(now, {
  storeId: 'C2KDNLT2H7DM',
  name: 'Age of Empires II: Definitive Edition',
  url: '/game/Age-of-Empires-II-Definitive-Edition/achievements',
  price: '£3.74',
  oldPrice: '£14.99',
  saleEnds: daysFrom(now, -3),
  checkedAt: daysFrom(now, -8),
  stats: stats({ achievementsUrl: '/game/Age-of-Empires-II-Definitive-Edition/achievements' })
});
// Not in a sale, with nothing more known of them yet
const fullPrice = { image: null, oldPrice: null, discount: null, saleEnds: null, stats: null };
const failed = cartItem(now, {
  ...fullPrice,
  storeId: '9NXVC0482QS5',
  name: 'LEGO Pirates of the Caribbean',
  url: '/game/LEGO-Pirates-of-the-Caribbean/achievements',
  price: '£4.12'
});
const checking = cartItem(now, {
  ...fullPrice,
  storeId: '9PGPQK0XTHRZ',
  name: 'G-Force',
  url: '/game/G-Force/achievements',
  price: '£9.99'
});
const euros = { ...tunic, price: '€4.99', oldPrice: '€19.99' };

const full = [gears, tunic, bundle(now), ended, failed, checking];

const baskets = {
  full,
  empty: [],
  twoCurrencies: [gears, euros],
  clearAsked: full,
  closed: full
} satisfies Record<string, CartItem[]>;

interface Args {
  basket: keyof typeof baskets;
}

const REFRESH_MS = 1500;

// The basket's buttons, as the shopping cart's store does them: a refresh takes a moment, then finds everything
const startBasket = (basket: Args['basket']) => {
  const items = signal<CartItem[]>(baskets[basket]);
  const states = signal<Record<string, LookupState>>({ [failed.storeId]: 'failed', [checking.storeId]: 'looking' });
  const timers: ReturnType<typeof setTimeout>[] = [];
  const setState = (storeId: string, state: LookupState): void => {
    states.value = { ...states.value, [storeId]: state };
  };
  const stateOf = (storeId: string): LookupState => states.value[storeId] ?? 'idle';

  const Button = () => <CartButton count={items.value.length} />;
  const Panel = () => (
    <CartPanel
      items={items.value}
      stateOf={stateOf}
      refreshStateOf={(storeId) => (stateOf(storeId) === 'looking' ? 'waiting' : 'ready')}
      onRemove={(storeId) => {
        items.value = items.value.filter((item) => item.storeId !== storeId);
      }}
      onClear={() => {
        items.value = [];
      }}
      onRefresh={(storeId) => {
        setState(storeId, 'looking');
        timers.push(
          setTimeout(() => {
            setState(storeId, 'idle');
            items.value = items.value.map((item) =>
              item.storeId === storeId
                ? { ...item, image: gears.image, saleEnds: item.discount && daysFrom(now, 10), checkedAt: Date.now() }
                : item
            );
          }, REFRESH_MS)
        );
      }}
    />
  );

  return { Button, Panel, stop: () => timers.forEach(clearTimeout) };
};

// In the site's signed-in header, where the shopping cart's start puts them: the cart after the wrench, the basket after
// the header
const InSiteHeader = ({ basket }: Args) => {
  const header = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const siteHeader = header.current;
    const navigationBar = siteHeader?.querySelector('nav');
    const gamerToggle = navigationBar?.querySelector('[data-tgl="nav-gamer"]');
    const page = siteHeader?.parentElement;
    if (!page || !navigationBar || !gamerToggle) {
      return undefined;
    }

    shoppingCartOpen.value = basket !== 'closed';
    const { Button, Panel, stop } = startBasket(basket);
    const roots = [
      mount(<Button />, navigationBar, gamerToggle.nextSibling),
      mount(<SettingsMenuButton />, navigationBar, gamerToggle.nextSibling),
      mount(<Panel />, page, siteHeader.nextSibling)
    ];

    if (basket === 'clearAsked') {
      [...page.querySelectorAll('button')].find(({ textContent }) => textContent === 'Clear basket')?.click();
    }

    return () => {
      stop();
      roots.forEach((root) => root.unmount());
    };
  }, [basket]);

  return <header ref={header} dangerouslySetInnerHTML={{ __html: siteMarkup(headerSignedIn, 'header') }} />;
};

const meta = {
  title: 'All Pages/Shopping Cart/CartPanel',
  render: (args) => <InSiteHeader key={args.basket} {...args} />,
  parameters: { sitePage: headerSignedIn },
  args: { basket: 'full' },
  argTypes: {
    basket: choice('State', 'Basket', {
      full: 'Full: two on sale, a bundle, an ended sale, a failed check and one still going',
      empty: 'Empty',
      twoCurrencies: 'Two currencies',
      clearAsked: 'Full, with Clear basket pressed',
      closed: 'Closed'
    })
  },
  beforeEach: () => () => {
    shoppingCartOpen.value = false;
  }
} satisfies Meta<Args>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheHeader: Story = {};
