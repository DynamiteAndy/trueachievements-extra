export { settingsMenu } from './settings-tabs';
export { default as allPages, forgetGiveawayTries } from './all-pages';
export { default as staffWalkthrough } from './staff/walkthrough';
export { default as forum } from './forum';
export { default as news } from './news';
export { default as products } from './products';
export { default as game } from './game';
export { default as gamesList } from './games-list';
export { default as gamer } from './gamer';
export {
  readGuidePage,
  readReviewPage,
  isGuideSite,
  isOtherSisterSite,
  readRelatedPage,
  giveUpImportTab
} from './game';
// For the maintenance task (src/maintenance.ts): the hand-over it takes, the stored lists it carries over and sweeps,
// and the check a visit makes of the staff pages' copy
export {
  forgetUnlinkedGuidePages,
  forgetUnlinkedReviewPages,
  takeAllHandedOverGuides,
  takeAllHandedOverReviews
} from './game';
export { ownerProgressUrls } from './forum';
export { previewPageWalkthroughs, updateAchievementsCopy } from './staff/walkthrough';
