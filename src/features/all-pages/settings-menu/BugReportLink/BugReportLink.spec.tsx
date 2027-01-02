import { settings } from '@ta-x-storage';
import { changeSettingLive, mountForTest, setEveryToggle } from '@ta-x-test';
import { act } from 'preact/test-utils';

import { settingsMenuOpen } from '../settings-menu-open';

import { BugReportLink } from './BugReportLink';

const settingsIn = (link: HTMLAnchorElement): string | null => new URL(link.href).searchParams.get('settings');

describe('BugReportLink', () => {
  test('should leave its address until the menu opens, then keep it up to date', async () => {
    setEveryToggle(false);
    const { element } = mountForTest(<BugReportLink version="4.0.0" />, document.createElement('div'));
    const link = element as HTMLAnchorElement;
    expect(link.hasAttribute('href')).toBe(false);

    await act(() => {
      settingsMenuOpen.value = true;
    });
    expect(settingsIn(link)).toBe('');

    await changeSettingLive(settings.allPages.emojis, true);
    expect(settingsIn(link)).toBe('allPages.emojis');
  });
});
