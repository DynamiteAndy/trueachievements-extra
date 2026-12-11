import { useEffect, useLayoutEffect, useState } from 'preact/hooks';

import {
  cancelWaitingImports,
  GuideLinks,
  guidePageFor,
  isGuidePageLinked,
  linkImports,
  type GuideLink
} from '../../shared';
import { saveGuideLinks } from '../guide-site-links';
import { forgetImportedGuides, getImportedGuides, importedGuidesKey, importGuidesFrom } from '../imported-guides';
import { forgetPickedGuides } from '../picked-guides';

import type { GuideSite } from '../guide-sites';

// A guide page's row once its guides have been read
export const guidesStatus = ({ guides }: GuideLink): string | null =>
  guides === null ? null : guides === 1 ? '1 guide' : `${guides} guides`;

interface GuideSitePanelProps {
  site: GuideSite;
  // The game's linked guide pages when the page loaded
  initialLinks: GuideLink[];
  // Its links as they change, which ImportGuides reads the guides of, and keeps for when the tab is turned off and on
  // again
  onLinks: (links: GuideLink[]) => void;
}

// A guide site's tab: the game's linked guide pages with their guides' status, adding (reading the guides in a tab the
// browser opens), importing and removing them
export const GuideSitePanel = ({ site, initialLinks, onLinks }: GuideSitePanelProps) => {
  const [links, setLinks] = useState(initialLinks);

  const update = (url: string, changes: Partial<GuideLink>): void =>
    setLinks((current) => current.map((link) => (link.url === url ? { ...link, ...changes } : link)));

  // Drops a guide page's stored guides and picks once no game links it (checked after this game's links were saved),
  // and its import if it's waiting its turn
  const forget = (url: string): void => {
    cancel(url);
    if (!isGuidePageLinked(site.setting, url)) {
      forgetImportedGuides(url).catch(() => undefined);
      forgetPickedGuides(url);
    }
  };

  // Importing a page's guides, or reading a new link's when they've been read already
  const queue = `guides:${site.id}`;
  const { importLink, readLink, cancel } = linkImports({
    queue,
    read: getImportedGuides,
    importFrom: importGuidesFrom,
    toChanges: (guides): Partial<GuideLink> => ({ guides: guides?.length ?? null }),
    update,
    logArea: 'import-guides',
    noun: 'guides'
  });

  // A new link is saved and its guides read straight away; false if it isn't one of the site's pages for a game. Any of
  // them gives the game's guide page, the one link its guides and its review share
  const add = (value: string): boolean => {
    const guidePage = guidePageFor(site.id, value);

    if (!guidePage) {
      return false;
    }

    const url = importedGuidesKey(guidePage);

    if (links.some((link) => link.url === url)) {
      return true;
    }

    const next = [...(site.multiple ? links : []), { url, guides: null, importing: false }];
    setLinks(next);
    saveGuideLinks(site, next);

    if (!site.multiple) {
      links.forEach((link) => forget(link.url));
    }

    // Not awaited: the row shows "Importing…" meanwhile
    void readLink(url);

    return true;
  };

  const remove = (url: string): void => {
    const next = links.filter((link) => link.url !== url);
    setLinks(next);
    saveGuideLinks(site, next);
    forget(url);
  };

  useEffect(() => onLinks(links), [links, onLinks]);

  // The site turned off takes its tab away: its pages waiting their turn aren't imported (a layout effect's cleanup, as
  // a useEffect's runs after the next paint)
  useLayoutEffect(() => () => cancelWaitingImports(queue), [queue]);

  return (
    <GuideLinks
      site={site.guide.name}
      links={links}
      status={guidesStatus}
      multiple={site.multiple}
      summary={site.summary}
      askInformation={site.askInformation}
      askLabel={site.askLabel}
      onAdd={add}
      onRemove={remove}
      onImport={(url) => {
        void importLink(url);
      }}
    />
  );
};
