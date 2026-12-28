import { settings } from '@ta-x-storage';
import { CheckboxSetting, ToggleGroup } from '@ta-x-ui';

// The sticky header's settings in the settings menu
export const StickyHeaderSettings = () => {
  const stickyHeader = settings.allPages.stickyHeader;

  return (
    <ToggleGroup
      label="Sticky Header"
      setting={stickyHeader.enabled}
      helperTextWhenChecked="This feature may cause some sticky elements to look buggy. Let me know what you spot!"
    >
      <CheckboxSetting label="Remain Stuck" setting={stickyHeader.remainStuck} />
      <CheckboxSetting
        label="Fit Menus To Window"
        setting={stickyHeader.fitMenus}
        helperText="Adds columns to the header's menus when they're too tall for the window."
      />
    </ToggleGroup>
  );
};
