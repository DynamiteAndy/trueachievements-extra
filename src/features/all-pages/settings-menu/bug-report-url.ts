import { bugs } from '@ta-x-project-root/package.json';
import { settingsList } from '@ta-x-storage';

// The bug report form (.github/ISSUE_TEMPLATE/bug_report.yml), with what the script knows filled in: GitHub fills a
// form's text fields from the address, by their ids, and the user sees them all before posting. Settings go by name, and
// only those turned on: others can hold the user's own words, such as the keyword lists. The emojis' skin tones say
// something of the user and nothing of a bug, and the form is public, so they're left out
export const bugReportUrl = (version: string): string => {
  const url = new URL(`${bugs.url}/new`);

  url.search = new URLSearchParams({
    template: 'bug_report.yml',
    version,
    browser: [navigator.userAgent, GM_info.scriptHandler, GM_info.version].filter(Boolean).join(' '),
    theme: document.querySelector('[data-theme="dark"]') ? 'Dark' : 'Light',
    settings: settingsList()
      .filter(({ path, setting }) => setting.value === true && !path.startsWith('allPages.emojiSkinTones.'))
      .map(({ path }) => path)
      .join('\n')
  }).toString();

  return url.href;
};
