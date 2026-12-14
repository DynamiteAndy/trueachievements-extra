import { settings } from '@ta-x-storage';
import { Accordion, CheckboxSetting } from '@ta-x-ui';

// The Fallbacks group in the settings menu's General tab: what to do when Cloudflare's check stops a page loading
export const FallbacksSettings = () => {
  const fallbacks = settings.allPages.fallbacks;

  return (
    <Accordion title="Fallbacks" contentClasses="t-settings">
      <CheckboxSetting label="Load Blocked Pages In A Background Tab" setting={fallbacks.backgroundTab} />
    </Accordion>
  );
};
