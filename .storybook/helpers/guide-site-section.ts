// What Extra Guides' and Extra Reviews' stories share: both are the side column's section with a tab for each guide site
// (SiteSection), so both take the same controls, in the same words, and do the same things in the tab selected

// The selected tab's control
export const selectedTab = 'Selected tab';

// The game's pages on the guide sites
export const linkedPagesName = 'Its pages on the guide sites';
export const linkedPages = {
  none: 'None linked: each site asks for its page',
  linked: 'Linked, not imported yet',
  some: 'Linked, every other one imported',
  imported: 'Linked and imported'
} as const;

// What the reader does in the selected tab once the section's there. Each runs again when a control changes, which
// remounts the story, so it's an arg rather than a play function
export const sectionActions = {
  nothing: 'Nothing',
  fieldOpened: 'Its + or pencil clicked: the field for a page',
  importing: 'Its page being imported, the site not answering yet (after 30 seconds it says where to look)',
  importFailed: 'Its page imported, but nothing could be read from it',
  imported: 'Its page imported'
} as const;

export const importsPage = (action: string): boolean => action.startsWith('import');

// An element the section draws, once it's there; none if it doesn't come in time, or once the story's gone
export const drawn = async <T>(find: () => T | null | undefined, stopped: () => boolean): Promise<T | undefined> => {
  for (let tries = 0; tries < 100 && !stopped(); tries++) {
    const found = find();
    if (found) {
      return found;
    }

    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  return undefined;
};

// Selects the site's tab (the first stays selected where it has none: turned off, or not on this page), and gives the
// panel then showing
export const selectTab = async (
  section: () => Element | null,
  label: string | undefined,
  stopped: () => boolean
): Promise<HTMLElement | undefined> => {
  const tabs = await drawn(() => {
    const found = [...(section()?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])];

    return found.length > 0 ? found : undefined;
  }, stopped);
  const tab =
    tabs?.find(({ textContent }) => textContent.trim() === label) ??
    tabs?.find((each) => each.getAttribute('aria-selected') === 'true');
  if (tab?.getAttribute('aria-selected') === 'false') {
    tab.click();
  }

  // By the tab's own panel, not whichever shows: the last tab's still does until the click is drawn
  return drawn(() => {
    const panel = document.getElementById(tab?.getAttribute('aria-controls') ?? '');

    return panel?.checkVisibility() ? panel : undefined;
  }, stopped);
};

// Clicks the panel's + (a site taking several pages) or pencil (one taking one)
export const openField = async (panel: HTMLElement | undefined, stopped: () => boolean): Promise<void> => {
  const button = await drawn(
    () =>
      [...(panel?.querySelectorAll<HTMLElement>('[role="button"], button') ?? [])].find((each) =>
        /^(Add a|Change the) /.test(each.getAttribute('aria-label') ?? each.title)
      ),
    stopped
  );
  button?.click();
};
