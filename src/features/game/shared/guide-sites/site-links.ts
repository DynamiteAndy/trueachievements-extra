import { useLayoutEffect, useRef, useState } from 'preact/hooks';

import type { Setting } from '@ta-x-storage';

import { cancelWaitingImports, linkImports } from './link-imports';

import type { SiteLink } from './GuideLinks';
import type { GuideSiteDetails, GuideSiteId } from './site-pages';

// A site with a tab in a feature's section: its details, and whether the feature has it turned on in the settings menu
export type SectionSite<Id extends GuideSiteId = GuideSiteId> = GuideSiteDetails<Id> & { enabled: Setting<boolean> };

// Each site's links, keyed by its id
export type SitesLinks<Site extends SectionSite, Link extends SiteLink> = Record<Site['id'], Link[]>;

interface SiteLinksOptions<Site extends SectionSite, Link extends SiteLink, Read> {
  sites: Site[];
  // Every site's links, read before the section mounts, so a site shows complete, and at once when it's turned on
  initialLinks: SitesLinks<Site, Link>;
  // Whose imports these are (guides, reviews): a site's take turns with each other, as `${feature}:${site}`
  feature: string;
  // As linkImports reads, imports and shows a page
  read: (url: string) => Promise<Read | null>;
  importFrom: (url: string, signal?: AbortSignal) => Promise<void>;
  toChanges: (read: Read | null) => Partial<Link>;
  logArea: string;
  noun: string;
  // A new link's row, before its page is read
  newLink: (url: string) => Link;
  // Links the page typed for the game and saves it, after the site's other links or in their place (`links`, as they
  // are): the page's address, or null if it isn't one of the site's pages for a game
  link: (site: Site, value: string, links: Link[]) => string | null;
  // Saves the game's links without the page (`links`, as they are after it)
  unlink: (site: Site, url: string, links: Link[]) => void;
  // Drops what was read from a page, once no game links it
  forget: (site: Site, url: string) => void;
}

export interface SiteLinks<Site extends SectionSite, Link extends SiteLink> {
  links: SitesLinks<Site, Link>;
  // A new link, saved and its page read straight away (imported, unless it's been read already); false if it isn't one
  // of the site's pages for a game
  add: (site: Site, value: string) => boolean;
  remove: (site: Site, url: string) => void;
  importLink: (site: Site, url: string) => void;
}

const importQueue = (feature: string, site: string): string => `${feature}:${site}`;

// A feature's linked pages on each site, kept for the page's life, so a site turned off and on again comes back as it
// was left: adding, removing and importing them. A site turned off (or the section gone) imports none of its pages
// waiting their turn, which show as not imported, and the one importing finishes
export const useSiteLinks = <Site extends SectionSite, Link extends SiteLink, Read>({
  sites,
  initialLinks,
  feature,
  read,
  importFrom,
  toChanges,
  logArea,
  noun,
  newLink,
  link,
  unlink,
  forget: forgetRead
}: SiteLinksOptions<Site, Link, Read>): SiteLinks<Site, Link> => {
  type Id = Site['id'];
  const [links, setLinks] = useState(initialLinks);

  const change = (site: Id, changed: (current: Link[]) => Link[]): void =>
    setLinks((current) => {
      const next = changed(current[site]);
      return next === current[site] ? current : { ...current, [site]: next };
    });

  const importsFor = (site: Id) =>
    linkImports<Read, Link>({
      queue: importQueue(feature, site),
      read,
      importFrom,
      toChanges,
      update: (url, changes) =>
        change(site, (current) => current.map((row) => (row.url === url ? { ...row, ...changes } : row))),
      logArea,
      noun
    });

  // Its import too, if it's waiting its turn
  const forget = (site: Site, url: string): void => {
    importsFor(site.id).cancel(url);
    forgetRead(site, url);
  };

  const add = (site: Site, value: string): boolean => {
    const current = links[site.id as Id];
    const url = link(site, value, current);

    if (!url) {
      return false;
    }

    if (current.some((row) => row.url === url)) {
      return true;
    }

    change(site.id, (before) => [...(site.multiple ? before : []), newLink(url)]);

    // A one-page site's new link replaced its old one, whose page goes unless another game links it
    if (!site.multiple) {
      current.forEach((row) => forget(site, row.url));
    }
    // Not awaited: the row shows "Importing…" meanwhile
    void importsFor(site.id).readLink(url);
    return true;
  };

  const remove = (site: Site, url: string): void => {
    unlink(
      site,
      url,
      links[site.id as Id].filter((row) => row.url !== url)
    );
    forget(site, url);
    change(site.id, (current) => current.filter((row) => row.url !== url));
  };

  // A site turned off: its pages waiting their turn aren't imported, and show as not imported (a layout effect, so
  // it's before the next paint)
  const shownKey = sites
    .filter(({ enabled }) => enabled.value)
    .map(({ id }) => id)
    .join(' ');
  const shownBeforeRef = useRef(shownKey);
  useLayoutEffect(() => {
    const shownNow = shownKey.split(' ');
    const turnedOff = shownBeforeRef.current.split(' ').filter((id) => id !== '' && !shownNow.includes(id)) as Id[];
    shownBeforeRef.current = shownKey;

    if (turnedOff.length === 0) {
      return;
    }

    turnedOff.forEach((site) => cancelWaitingImports(importQueue(feature, site)));
    setLinks((current) => {
      const next = { ...current };
      turnedOff.forEach((site) => {
        next[site] = current[site].map((row) => (row.waiting ? { ...row, importing: false, waiting: false } : row));
      });
      return next;
    });
  }, [shownKey, feature]);

  // The section gone, none is (a layout effect's cleanup, as a useEffect's runs after the next paint)
  useLayoutEffect(
    () => () => sites.forEach(({ id }) => cancelWaitingImports(importQueue(feature, id))),
    [sites, feature]
  );

  return {
    links,
    add,
    remove,
    importLink: (site, url) => {
      void importsFor(site.id).importLink(url);
    }
  };
};
