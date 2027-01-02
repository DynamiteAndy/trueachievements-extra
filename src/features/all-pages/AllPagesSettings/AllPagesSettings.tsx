import { EmojisSettings } from '../emojis/EmojisSettings';
import { FallbacksSettings } from '../fallbacks/FallbacksSettings';
import { GiveawayAutoOptInSettings } from '../giveaway-auto-opt-in/GiveawayAutoOptInSettings';
import { OneClickVideosSettings } from '../one-click-videos/OneClickVideosSettings';
import { ShoppingCartSettings } from '../shopping-cart/ShoppingCartSettings';
import { StickyHeaderSettings } from '../sticky-header/StickyHeaderSettings';

// The settings menu's General tab
export const AllPagesSettings = () => (
  <>
    <StickyHeaderSettings />
    <EmojisSettings />
    <OneClickVideosSettings />
    <GiveawayAutoOptInSettings />
    <ShoppingCartSettings />
    <FallbacksSettings />
  </>
);
