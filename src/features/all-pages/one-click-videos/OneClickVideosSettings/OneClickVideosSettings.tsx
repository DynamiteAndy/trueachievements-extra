import { settings } from '@ta-x-storage';
import { CheckboxSetting } from '@ta-x-ui';

// The one-click videos' setting in the settings menu
export const OneClickVideosSettings = () => {
  const allPages = settings.allPages;

  return <CheckboxSetting label="Play Videos With One Click" setting={allPages.oneClickVideos} />;
};
