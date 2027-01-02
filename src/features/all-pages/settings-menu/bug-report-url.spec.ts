import fs from 'node:fs';
import path from 'node:path';

import { find, setEveryToggle, setHtml, setSettings, stubPageGlobal } from '@ta-x-test';
import { parse } from 'yaml';

import { bugReportUrl } from './bug-report-url';

const form = parse(
  fs.readFileSync(path.resolve(import.meta.dirname, '../../../../.github/ISSUE_TEMPLATE/bug_report.yml'), 'utf8')
) as { body: { type: string; id: string }[] };

const setTheme = (theme: string): void => {
  setHtml('@ta-x-test-views/xbox-sales/sale-list-with-hot-content.html');
  find('.page').dataset.theme = theme;
};

const filledIn = (): Record<string, string> => Object.fromEntries(new URL(bugReportUrl('4.0.0')).searchParams);

describe('all-pages/settings-menu/bug-report-url', () => {
  test('should fill in the version, browser, theme and settings turned on', () => {
    stubPageGlobal('GM_info', { scriptHandler: 'Tampermonkey', version: '5.4.1' });
    setTheme('dark');
    setEveryToggle(false);
    setSettings({
      'allPages.emojis': true,
      'allPages.emojiSkinTones.dark': true,
      'forum.threadFilter': true,
      'forum.threadFilterKeywords': ['a private word']
    });

    expect(bugReportUrl('4.0.0')).toMatch(
      /^https:\/\/github\.com\/dynamiteandy\/trueachievements-extra\/issues\/new\?/
    );
    expect(filledIn()).toEqual({
      template: 'bug_report.yml',
      version: '4.0.0',
      browser: `${navigator.userAgent} Tampermonkey 5.4.1`,
      theme: 'Dark',
      settings: 'allPages.emojis\nforum.threadFilter'
    });
  });

  test.each(['normal', ''])("should say the site's theme is light when it's '%s'", (theme) => {
    setTheme(theme);

    expect(filledIn().theme).toBe('Light');
  });

  // GitHub ignores a name the form has no field for, and is only known to fill text fields
  test("should fill in only the form's own text fields", () => {
    const textFields = form.body.filter(({ type }) => type === 'input' || type === 'textarea').map(({ id }) => id);
    const { template, ...fields } = filledIn();

    expect(template).toBe('bug_report.yml');
    expect(Object.keys(fields).filter((id) => !textFields.includes(id))).toEqual([]);
  });
});
