import { classNames, counted } from '@ta-x-lib';
import { Accordion, Clock, Cross, Refresh, Star, Trophy } from '@ta-x-ui';
import { useLayoutEffect, useRef } from 'preact/hooks';

import { bundlesWith } from '../bundles';
import { saleHasEnded } from '../cart';
import { saleEndsText, staleText } from '../sale-dates';
import styles from '../styles';

import type { CartItem, GameStats, LookupState, RefreshState } from '../types';

const NORMAL_PRICE = 'Normal price when you added it. Not counted in the total.';

const Score = ({ taScore }: Pick<GameStats, 'taScore'>) =>
  taScore === null ? null : <span>{taScore.toLocaleString('en-GB')} TA</span>;

const Achievements = ({ achievements, achievementsUrl, baseGameOnly }: GameStats) => {
  if (achievements === null) {
    return null;
  }

  const count = (
    <>
      <Trophy /> {counted(achievements, 'achievement')}
    </>
  );
  const title = baseGameOnly ? 'Base game achievements' : undefined;

  return achievementsUrl ? (
    <a href={achievementsUrl} title={title}>
      {count}
    </a>
  ) : (
    <span title={title}>{count}</span>
  );
};

const CompletionTime = ({ completionTime }: Pick<GameStats, 'completionTime'>) =>
  completionTime === null ? null : (
    <span title="Completion time">
      <Clock /> {completionTime}
    </span>
  );

const Rating = ({ rating }: Pick<GameStats, 'rating'>) =>
  rating === null ? null : (
    <span title="Rating" class={styles.rating}>
      <Star /> <span class={styles.hidden}>Rating </span>
      {rating}
    </span>
  );

// The first two rows, each left out when nothing on it is known
const Stats = ({ stats }: { stats: GameStats }) => (
  <>
    {(stats.taScore !== null || stats.achievements !== null) && (
      <div class={styles.row}>
        <Score {...stats} />
        <Achievements {...stats} />
      </div>
    )}
    {(stats.completionTime !== null || stats.rating !== null) && (
      <div class={styles.row}>
        <CompletionTime {...stats} />
        <Rating {...stats} />
      </div>
    )}
  </>
);

// A full-price item has no sale to show
const isInSale = ({ discount, oldPrice, saleEnds }: CartItem): boolean =>
  discount !== null || oldPrice !== null || saleEnds !== null;

const Sale = ({ item, now }: Pick<ItemState, 'item' | 'now'>) => (
  <div class={styles.row}>
    {saleHasEnded(item, now) ? (
      <span class={classNames(styles.badge, styles.ended)}>Sale ended</span>
    ) : (
      item.discount !== null && <span class={styles.badge}>{item.discount}% off</span>
    )}
    <span>{saleEndsText(item, now)}</span>
  </div>
);

interface ItemState {
  item: CartItem;
  state: LookupState;
  now: number;
}

const freshnessText = ({ item, state, now }: ItemState): string | null => {
  if (state === 'looking') {
    return 'Checking…';
  }

  return state === 'failed' ? "Couldn't get full details" : staleText(item, now);
};

// What's known of the item's details when they aren't fresh
const Freshness = (props: ItemState) => {
  const text = freshnessText(props);

  return text === null ? null : <div class={styles.note}>{text}</div>;
};

// Whether another check could tell the user something: there's a gap to fill, or what's shown may be out of date
const needsRefresh = ({ item, state, now }: ItemState): boolean =>
  state !== 'idle' ||
  saleHasEnded(item, now) ||
  staleText(item, now) !== null ||
  (item.discount !== null && item.saleEnds === null) ||
  item.image === null;

interface RefreshButtonProps extends Pick<CartItemRowProps, 'item' | 'state' | 'onRefresh'> {
  ready: boolean;
}

// Reads this item's details again. Never disabled, only marked so, as a disabled button would drop the keyboard's focus
const RefreshButton = ({ item, state, ready, onRefresh }: RefreshButtonProps) => {
  const waitingTitle = state === 'looking' ? 'Checking…' : 'Checked just now';
  const button = useRef<HTMLButtonElement>(null);

  // It goes once a check leaves nothing to refresh, so the focus moves to its item rather than being lost
  useLayoutEffect(
    () => () => {
      if (button.current && button.current === document.activeElement) {
        button.current.closest('li')?.focus({ preventScroll: true });
      }
    },
    []
  );

  return (
    <button
      ref={button}
      type="button"
      class={classNames(styles.refresh, state === 'looking' && styles.refreshing)}
      aria-label={`Refresh ${item.name}`}
      aria-disabled={!ready}
      title={ready ? 'Refresh' : waitingTitle}
      onClick={ready ? onRefresh : undefined}
    >
      <Refresh />
    </button>
  );
};

export interface CartItemRowProps {
  item: CartItem;
  // The whole basket, for the products this game is also in
  items: CartItem[];
  state: LookupState;
  refreshState: RefreshState;
  now: number;
  onRemove: () => void;
  onRefresh: () => void;
}

// An item in the basket. Each part the site didn't give is left out
export const CartItemRow = ({ item, items, state, refreshState, now, onRemove, onRefresh }: CartItemRowProps) => {
  const { name, url, image, price, oldPrice, stats, includedGames } = item;
  const ended = saleHasEnded(item, now);

  return (
    // Focused by script when what had the focus in the list goes (CartPanel)
    <li class={styles.item} tabIndex={-1} aria-label={name}>
      <div class={styles.image}>{image && <img src={image} alt="" loading="lazy" />}</div>

      <div class={styles.details}>
        <div class={styles.name}>{url ? <a href={url}>{name}</a> : name}</div>
        {stats && includedGames.length === 0 && <Stats stats={stats} />}
        {isInSale(item) && <Sale item={item} now={now} />}
        <Freshness item={item} state={state} now={now} />
        {bundlesWith(item, items).map((bundle) => (
          <div key={bundle.storeId} class={styles.note}>
            Also in {bundle.name} ({bundle.price})
          </div>
        ))}
      </div>

      <div class={styles.actions}>
        <button type="button" class={styles.remove} aria-label={`Remove ${name}`} title="Remove" onClick={onRemove}>
          <Cross />
        </button>
        {refreshState !== 'none' && needsRefresh({ item, state, now }) && (
          <RefreshButton item={item} state={state} ready={refreshState === 'ready'} onRefresh={onRefresh} />
        )}
      </div>

      <div class={classNames(styles.prices, ended && styles.ended)}>
        {ended ? (
          <b title={NORMAL_PRICE}>{oldPrice ?? price}</b>
        ) : (
          <>
            {oldPrice && (
              <s>
                <span class={styles.hidden}>Was </span>
                {oldPrice}
              </s>
            )}
            <b>{price}</b>
          </>
        )}
      </div>

      {includedGames.length > 0 && (
        <div class={styles.included}>
          <Accordion title={counted(includedGames.length, 'included game')}>
            <ul>
              {includedGames.map((game) => (
                <li key={game.url} class={styles.includedGame}>
                  {game.image && <img src={game.image} alt="" loading="lazy" />}
                  <div>
                    <a href={game.url}>{game.name}</a>
                    <div class={styles.row}>
                      <Score {...game} />
                      <Achievements {...game} />
                      <CompletionTime {...game} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Accordion>
        </div>
      )}
    </li>
  );
};
