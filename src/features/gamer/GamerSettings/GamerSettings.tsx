import { GamerAchievementsSettings } from '../achievements/GamerAchievementsSettings';
import { GameCollectionSettings } from '../game-collection/GameCollectionSettings';

// The settings menu's Gamer tab: a group for each page
export const GamerSettings = () => (
  <>
    <GamerAchievementsSettings />
    <GameCollectionSettings />
  </>
);
