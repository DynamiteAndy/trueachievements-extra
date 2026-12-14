import { settings } from '@ta-x-storage';
import { changeSetting, find, mountInPage, setSettings } from '@ta-x-test';

import { CheckboxSetting } from '../CheckboxSetting';

import { ToggleGroup } from './ToggleGroup';

describe('ToggleGroup', () => {
  const { enabled, remainStuck } = settings.allPages.stickyHeader;

  test('should show its rows under its toggle only while the toggle is on', () => {
    setSettings({ 'allPages.stickyHeader.enabled': false });
    const { container } = mountInPage(
      <ToggleGroup label="Sticky Header" setting={enabled} helperTextWhenChecked="It's on">
        <CheckboxSetting label="Remain Stuck" setting={remainStuck} />
      </ToggleGroup>
    );
    const rows = (): string[] => [...find('.ta-x-toggle-group', container).children].map((row) => row.textContent);
    const toggle = find<HTMLInputElement>('#ta-x-all-pages-sticky-header-enabled', container);
    expect(rows()).toEqual(['Sticky Header']);

    changeSetting(toggle, true);
    expect(rows()).toEqual(["Sticky HeaderIt's on", 'Remain Stuck']);

    changeSetting(toggle, false);
    expect(rows()).toEqual(['Sticky Header']);
  });
});
