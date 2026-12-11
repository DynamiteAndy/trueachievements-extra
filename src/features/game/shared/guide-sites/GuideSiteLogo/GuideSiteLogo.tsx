import { GamertagNationIcon } from '../icons/GamertagNationIcon';
import { PlaystationTrophiesIcon } from '../icons/PlaystationTrophiesIcon';
import { PsnProfilesIcon } from '../icons/PsnProfilesIcon';
import { XboxAchievementsIcon } from '../icons/XboxAchievementsIcon';
import styles from '../styles';

import type { GuideSiteId } from '../site-pages';

// A guide site's logo, beside its name wherever its guides or its review are shown
export const GuideSiteLogo = ({ site }: { site: GuideSiteId }) => {
  switch (site) {
    case 'xbox-achievements':
      return <XboxAchievementsIcon class={styles.xboxAchievementsIcon} />;
    case 'playstation-trophies':
      return <PlaystationTrophiesIcon class={styles.playstationTrophiesIcon} />;
    case 'gamertag-nation':
      return <GamertagNationIcon class={styles.gamertagNationIcon} />;
    case 'psnprofiles':
      return <PsnProfilesIcon class={styles.psnProfilesIcon} />;
  }
};
