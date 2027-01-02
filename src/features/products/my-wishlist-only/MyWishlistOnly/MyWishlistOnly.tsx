import { filterByWishlist } from '../filter-by-wishlist';

const id = 'ta-x-my-wishlist-only';

// A checkbox like the View and Filter dropdown's own (Exclude no achievements). It has no name: the site sends every
// named field in the dropdown with its requests
export const MyWishlistOnly = () => (
  <div>
    <div class="frm-grp frm-chk alg-r">
      <input
        type="checkbox"
        class="checkbox"
        id={id}
        onChange={(event) => filterByWishlist(event.currentTarget.checked)}
      />
      <label class="checkboxcaption" for={id}>
        My wishlist only
      </label>
    </div>
  </div>
);
