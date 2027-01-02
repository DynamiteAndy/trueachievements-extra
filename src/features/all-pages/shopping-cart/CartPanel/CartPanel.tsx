import { classNames, counted } from '@ta-x-lib';
import { buyLinkUrl } from '@ta-x-site';
import { useEffect, useRef, useState } from 'preact/hooks';

import { HeaderPanel, HeaderPanelStyles } from '../../shared/header-panel';
import { saleHasEnded } from '../cart';
import { CartItemRow } from '../CartItemRow';
import { ConfirmDialog } from '../ConfirmDialog';
import { shoppingCartOpen } from '../shopping-cart-open';
import styles from '../styles';
import { totalsOf } from '../totals';

import type { CartItem, LookupState, RefreshState } from '../types';

// Opening more tabs than this asks first
const TABS_BEFORE_ASKING = 5;
// How often to look whether a refresh button that's waiting is ready
const READY_CHECK_MS = 5000;

export interface CartPanelProps {
  items: CartItem[];
  stateOf: (storeId: string) => LookupState;
  refreshStateOf: (storeId: string) => RefreshState;
  onRemove: (storeId: string) => void;
  onClear: () => void;
  onRefresh: (storeId: string) => void;
}

// Each after the last, in the basket's order
const openInStore = (items: CartItem[]): void =>
  items.forEach(({ storeUrl }) =>
    GM_openInTab(buyLinkUrl(storeUrl), { active: false, insert: false, setParent: true })
  );

// What to announce as a check of an item goes from one state to another
const announcementOf = (name: string, before: LookupState, after: LookupState): string | null => {
  if (after === 'looking') {
    return `Checking ${name}`;
  }

  if (before !== 'looking') {
    return null;
  }

  return after === 'failed' ? `Couldn't check ${name}` : `Checked ${name}`;
};

// Tells a screen reader how each check goes, which is otherwise only seen. A span, as the site hides a panel's own divs
// that aren't open, and hidden like that it would never be read out
const CheckStatus = ({ items, states }: { items: CartItem[]; states: LookupState[] }) => {
  const [message, setMessage] = useState('');
  const previousRef = useRef(new Map<string, LookupState>());

  useEffect(() => {
    items.forEach(({ storeId, name }, index) => {
      const before = previousRef.current.get(storeId);
      const after = states[index];
      const announcement = before && before !== after ? announcementOf(name, before, after) : null;

      if (announcement !== null) {
        setMessage(announcement);
      }
    });

    previousRef.current = new Map(items.map(({ storeId }, index) => [storeId, states[index]]));
  }, [items, states]);

  return (
    <span role="status" class={styles.hidden}>
      {message}
    </span>
  );
};

const Basket = ({ items, stateOf, refreshStateOf, onRemove, onClear, onRefresh }: CartPanelProps) => {
  // When the panel opened (this is built afresh each time), which its dates and totals are worked out for
  const [now] = useState(() => Date.now());
  const [asking, setAsking] = useState<'clear' | 'open' | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const { total, saved, ended } = totalsOf(items, now);
  const onSale = items.filter((item) => !saleHasEnded(item, now));
  const [checks, setChecks] = useState(0);
  const waiting = items.some(({ storeId }) => refreshStateOf(storeId) === 'waiting');

  // Nothing else draws the basket again when a minute has passed
  useEffect(() => {
    if (!waiting) {
      return undefined;
    }

    const timer = setTimeout(() => setChecks(checks + 1), READY_CHECK_MS);

    return () => clearTimeout(timer);
  }, [waiting, checks]);

  // The button pressed goes, so focus moves on before it does, rather than being lost to the page behind
  const focusItem = (index: number): void => {
    const item = list.current?.children[index] ?? list.current?.closest('[role="dialog"]');
    (item as HTMLElement | null | undefined)?.focus({ preventScroll: true });
  };

  if (items.length === 0) {
    return <div class={classNames('open', styles.empty)}>Your basket is empty. Add items from the sales pages.</div>;
  }

  return (
    <>
      <CheckStatus items={items} states={items.map(({ storeId }) => stateOf(storeId))} />
      <div class={classNames('open', styles.items)}>
        <ul ref={list}>
          {items.map((item, index) => (
            <CartItemRow
              key={item.storeId}
              item={item}
              items={items}
              state={stateOf(item.storeId)}
              refreshState={refreshStateOf(item.storeId)}
              now={now}
              onRemove={() => {
                focusItem(index < items.length - 1 ? index + 1 : index - 1);
                onRemove(item.storeId);
              }}
              onRefresh={() => onRefresh(item.storeId)}
            />
          ))}
        </ul>
      </div>

      <div class={classNames('open', HeaderPanelStyles.footer)}>
        <dl class={styles.totals}>
          {total && (
            <div>
              <dt>Total</dt>
              <dd>{total}</dd>
            </div>
          )}
          {saved && (
            <div>
              <dt>You save</dt>
              <dd>{saved}</dd>
            </div>
          )}
          <div>
            <dt>Items</dt>
            <dd>{items.length}</dd>
          </div>
        </dl>
        {ended > 0 && (
          <div class={styles.note}>
            {counted(ended, 'ended sale')} {ended === 1 ? "isn't" : "aren't"} in the total
          </div>
        )}
        <ul class="list-links buttons">
          <li>
            <button
              type="button"
              disabled={onSale.length === 0}
              onClick={() => (onSale.length > TABS_BEFORE_ASKING ? setAsking('open') : openInStore(onSale))}
            >
              Open all in store
            </button>
          </li>
          <li>
            <button type="button" onClick={() => setAsking('clear')}>
              Clear basket
            </button>
          </li>
        </ul>
      </div>

      {asking === 'clear' && (
        <ConfirmDialog
          question={`Remove ${counted(items.length, 'item')} from your basket?`}
          confirmLabel="Clear basket"
          onConfirm={() => {
            focusItem(-1);
            onClear();
          }}
          onClose={() => setAsking(null)}
        />
      )}
      {asking === 'open' && (
        <ConfirmDialog
          question={`Open ${onSale.length} tabs on the Xbox store?`}
          confirmLabel="Open all"
          onConfirm={() => openInStore(onSale)}
          onClose={() => setAsking(null)}
        />
      )}
    </>
  );
};

// The basket, opened from the cart in the header. Opening it reads nothing from the site
export const CartPanel = (props: CartPanelProps) => (
  <HeaderPanel
    open={shoppingCartOpen}
    label="Basket"
    closeLabel="Close Basket"
    class={styles.panel}
    buttonClass={styles.jsButton}
    bar={<span class={styles.title}>Basket</span>}
  >
    {shoppingCartOpen.value && <Basket {...props} />}
  </HeaderPanel>
);
