import { logger } from '@ta-x-lib';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';

import {
  cancelWaitingImports,
  guideSitesStyles,
  linkImports,
  TrueAchievementsIcon,
  TrueSteamAchievementsIcon,
  TrueTrophiesIcon,
  type ExtraTabs
} from '../shared';

import { guideSolutionPost } from './guide-posts';
import { getGameName } from './guide-site-links';
import {
  byScore,
  getRelatedGuides,
  importRelatedGuides,
  removeRelatedGuides,
  relatedSiteFor,
  relatedSites,
  type RelatedGuide,
  type RelatedRow,
  type RelatedSite,
  type RelatedSiteId
} from './related-guides';
import { RelatedPanel, type RelatedLink, type RelatedLinks } from './RelatedPanel';

import type { GuideAchievement } from './guide-matching';

const icons: Record<RelatedSiteId, () => preact.JSX.Element> = {
  trueachievements: () => <TrueAchievementsIcon class={guideSitesStyles.trueAchievementsIcon} />,
  truetrophies: () => <TrueTrophiesIcon class={guideSitesStyles.trueTrophiesIcon} />,
  truesteamachievements: () => <TrueSteamAchievementsIcon class={guideSitesStyles.trueSteamAchievementsIcon} />
};

// The line under an imported guide's site name, saying which version it came from. The domain may break before its
// ending, as TrueSteamAchievements.com is wider than the gamer column
const relatedInfo = (site: RelatedSite, version: string) => (
  <>
    The guide was imported from {version} - {site.domain.replace(/\.[^.]+$/, '')}
    <wbr />
    {site.domain.match(/\.[^.]+$/)?.[0]}
  </>
);

// A site's imported guides across its versions, each with the version it came from
const importedFrom = (site: RelatedSite, rows: RelatedRow[], links: RelatedLinks) =>
  rows
    .filter((row) => row.site === site.id)
    .flatMap((row) => (links[row.href]?.read ?? []).map((guide) => ({ row, guide })));

// A site's imported guides as solutions: the highest scored first, each saying which version it came from
const relatedPosts = (site: RelatedSite, rows: RelatedRow[], links: RelatedLinks) =>
  importedFrom(site, rows, links)
    .sort((a, b) => byScore(a.guide, b.guide))
    .map(({ row, guide }) =>
      guideSolutionPost({
        name: site.label,
        icon: icons[site.id](),
        href: guide.href,
        info: relatedInfo(site, row.name),
        guide: guide.guide,
        author: guide.author,
        authorHref: guide.authorHref,
        comments: guide.comments,
        votes: guide.votes
      })
    );

const importQueue = (site: RelatedSiteId): string => `related-guides:${site}`;

// The sister sites' tabs, and how many imported guides those turned on show
interface RelatedTabs {
  tabs: ExtraTabs | undefined;
  guideCount: number;
}

// The sister sites' tabs, on an achievement page only (its Related Achievements and Trophies rows are the achievement's
// own): the rows are read once a site is turned on, and each version's guides when the user imports them. Imports take
// turns and give up as a guide site's do; a site turned off or the tabs gone, none waiting its turn is imported
export const useRelatedTabs = (
  achievement: GuideAchievement | null,
  loadRows: () => Promise<RelatedRow[]>
): RelatedTabs => {
  const anyOn = relatedSites.some(({ enabled }) => enabled.value);
  const [rows, setRows] = useState<RelatedRow[] | null>(null);
  const [links, setLinks] = useState<RelatedLinks>({});
  const [unread, setUnread] = useState(false);

  useEffect(() => {
    if (!achievement || !anyOn || rows || unread) {
      return;
    }

    let live = true;
    void (async () => {
      const read = await loadRows().catch((error: unknown) => {
        logger.warn('related-guides', "the achievement's related rows couldn't be read", error);
        return null;
      });

      if (!read) {
        if (live) {
          setUnread(true);
        }

        return;
      }

      const stored = await Promise.all(
        read.map(
          async ({ href }) =>
            [href, { url: href, importing: false, read: await getRelatedGuides(href).catch(() => null) }] as const
        )
      );

      if (live) {
        setLinks(Object.fromEntries(stored));
        setRows(read);
      }
    })();

    return () => {
      live = false;
    };
  }, [achievement, anyOn, rows, unread, loadRows]);

  // A site turned off: its versions waiting their turn show as not imported, as useSiteLinks' pages do
  const sitesOff = relatedSites
    .filter(({ enabled }) => !enabled.value)
    .map(({ id }) => id)
    .join(' ');
  useLayoutEffect(() => {
    const isOff = ({ id }: RelatedSite): boolean => sitesOff.split(' ').includes(id);

    relatedSites.filter(isOff).forEach(({ id }) => cancelWaitingImports(importQueue(id)));
    setLinks((current) =>
      Object.fromEntries(
        Object.entries(current).map(([url, link]) => {
          const site = link.waiting && relatedSiteFor(new URL(url).hostname);
          return [url, site && isOff(site) ? { ...link, importing: false, waiting: false } : link];
        })
      )
    );
  }, [sitesOff]);

  useLayoutEffect(() => () => relatedSites.forEach(({ id }) => cancelWaitingImports(importQueue(id))), []);

  if (!achievement) {
    return { tabs: undefined, guideCount: 0 };
  }

  // Every row has its entry once the rows are read, before any can be imported
  const update = (url: string, changes: Partial<RelatedLink>): void =>
    setLinks((current) => ({ ...current, [url]: { ...current[url], ...changes } }));

  const imports = (site: RelatedSiteId) =>
    linkImports<RelatedGuide[], RelatedLink>({
      queue: importQueue(site),
      read: getRelatedGuides,
      importFrom: (url, signal) => importRelatedGuides(getGameName(), url, signal),
      toChanges: (read) => (read ? { read } : {}),
      update,
      logArea: 'related-guides',
      noun: 'related guides'
    });

  // As a guide link's Remove: its import too, if it's waiting its turn, and its guides once no game links its page
  const removeRow = (site: RelatedSiteId, url: string): void => {
    imports(site).cancel(url);
    update(url, { read: null, importing: false, waiting: false, slow: false, failed: false });
    removeRelatedGuides(getGameName(), url).catch((error: unknown) =>
      logger.warn('related-guides', "a version's guides couldn't be forgotten", error)
    );
  };

  const siteRows = (id: string): RelatedRow[] | null => rows?.filter((row) => row.site === id) ?? null;

  const tabs: ExtraTabs = {
    sites: relatedSites,
    content: (tab) => {
      const site = relatedSites.find(({ id }) => id === tab.id) ?? relatedSites[0];

      return (
        <RelatedPanel
          site={site}
          rows={siteRows(site.id)}
          unread={unread}
          links={links}
          onImport={(url) => void imports(site.id).importLink(url)}
          onRemove={(url) => removeRow(site.id, url)}
        />
      );
    },
    posts: (tab) => {
      const site = relatedSites.find(({ id }) => id === tab.id) ?? relatedSites[0];
      return relatedPosts(site, rows ?? [], links);
    }
  };

  return {
    tabs,
    guideCount: relatedSites
      .filter(({ enabled }) => enabled.value)
      .flatMap((site) => importedFrom(site, rows ?? [], links)).length
  };
};
