import { computed } from '@preact/signals';
import { classNames } from '@ta-x-lib';
import { Check, linkAction, Plus } from '@ta-x-ui';
import { useMemo } from 'preact/hooks';

import { addToCart, inCart, removeFromCart } from '../cart';
import styles from '../styles';

import type { CartSeed } from '../types';

// Beside a price: adds the item to the basket, then shows it's there, and pressed again takes it out
export const AddToCartButton = ({ seed }: { seed: CartSeed }) => {
  const { storeId, name } = seed.item;
  // Whether its own item is there, so a change to the basket renders only that item's buttons: an article has over a
  // thousand
  const added = useMemo(() => computed(() => inCart(storeId)), [storeId]).value;
  const label = added ? `Remove ${name} from your basket` : `Add ${name} to your basket`;

  return (
    <button
      type="button"
      class={classNames(styles.add, added && styles.added)}
      aria-label={label}
      title={added ? 'Remove from your basket' : 'Add to your basket'}
      onClick={linkAction(() => (added ? removeFromCart(storeId) : addToCart(seed)))}
    >
      {added ? <Check /> : <Plus />}
    </button>
  );
};
