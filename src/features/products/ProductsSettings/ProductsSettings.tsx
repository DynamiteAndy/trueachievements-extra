import { settings } from '@ta-x-storage';
import { CheckboxSetting, ToggleGroup } from '@ta-x-ui';

// The settings menu's Products tab
export const ProductsSettings = () => {
  const { products } = settings;

  return (
    <>
      <ToggleGroup label="Highlight Wishlist Items" setting={products.highlightWishlistItems}>
        <CheckboxSetting
          label="Include Bundles With Wishlist Items"
          setting={products.highlightBundlesContainingWishlistItems}
        />
      </ToggleGroup>

      <CheckboxSetting label="My Wishlist Only" setting={products.myWishlistOnly} />
    </>
  );
};
