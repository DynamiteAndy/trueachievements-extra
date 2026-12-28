import { bugReportUrl } from '../bug-report-url';
import { settingsMenuOpen } from '../settings-menu-open';

// Its own component, as its address reads every setting: a change draws only the link again, not the whole menu. Closed,
// the menu is on every page with nobody to click it, so the address waits until it opens
export const BugReportLink = ({ version }: { version: string }) => (
  <a href={settingsMenuOpen.value ? bugReportUrl(version) : undefined} target="_blank" rel="noopener noreferrer">
    Raise a Bug
  </a>
);
