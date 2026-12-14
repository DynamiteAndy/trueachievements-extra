import { settings } from '@ta-x-storage';
import { Accordion, CheckboxSetting } from '@ta-x-ui';

// A game's price page settings in the settings menu's Games tab
export const PriceSettings = () => {
  const price = settings.game.price;

  return (
    <Accordion title="Price" contentClasses="t-settings">
      <CheckboxSetting label="Fix Broken Trailers" setting={price.trailerFallback} />
    </Accordion>
  );
};
