import { applyLive, type Setting } from '@ta-x-storage';
import { useTabs } from '@ta-x-ui';
import { useLayoutEffect } from 'preact/hooks';

// A tab's site: its id, and the setting that turns it on
export type TabSite = { id: string; enabled: Setting<boolean> };

export interface SiteTabs<Site extends TabSite> {
  // The sites turned on, in their tabs' order
  shown: Site[];
  // The selected tab's site: the first shown until another is selected, and again once the one selected is turned off
  selected: Site | undefined;
  select: (id: string) => void;
  tabGroupId: string;
}

// A section's tab for each site turned on, its settings applied live (read with .value): a site turned on gets its tab
// at once, one turned off loses it
export const useSiteTabs = <Site extends TabSite>(sites: Site[]): SiteTabs<Site> => {
  const shown = sites.filter(({ enabled }) => enabled.value);
  const tabs = useTabs(shown[0]?.id ?? '');

  // Registered before the next paint, and gone with the section (a useEffect cleanup runs after the next paint)
  useLayoutEffect(() => applyLive(...sites.map(({ enabled }) => enabled)), [sites]);

  return {
    shown,
    selected: shown.find(({ id }) => id === tabs.selected) ?? shown[0],
    select: tabs.select,
    tabGroupId: tabs.tabGroupId
  };
};
