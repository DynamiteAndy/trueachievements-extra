import { settings } from '@ta-x-storage';
import { CheckboxSetting } from '@ta-x-ui';

// The shopping cart's setting in the settings menu
export const ShoppingCartSettings = () => {
  const allPages = settings.allPages;

  return <CheckboxSetting label="Shopping Cart" setting={allPages.shoppingCart} />;
};
