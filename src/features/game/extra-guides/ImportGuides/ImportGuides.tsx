import { counted } from '@ta-x-lib';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';

import {
  guidePageFor,
  isGuidePageLinked,
  SiteSection,
  useSiteLinks,
  type GuideLink,
  type GuideSiteId
} from '../../shared';
import { GuideCounts, type CountedSite } from '../guide-counts';
import { shownGuidePost, solutionsList } from '../guide-posts';
import { matchPages, readPages, saveGuideLinks, shownGuides } from '../guide-site-links';
import { guideTabOrder } from '../guide-site-list';
import { GuideChoices } from '../GuideChoices';
import { forgetImportedGuides, getImportedGuides, importedGuidesKey, importGuidesFrom } from '../imported-guides';
import { forgetPickedGuides, pickedGuides, pickGuide, unpickGuide } from '../picked-guides';
import { useRelatedTabs } from '../related-tabs';
import { loadSharedTitles, needsSharedTitles } from '../shared-titles';
import styles from '../styles';

import type { GuideAchievement, SharedTitles } from '../guide-matching';
import type { LinkedPage, LoadedGuideSite, PageMatch } from '../guide-site-links';
import type { GuideSite } from '../guide-sites';
import type { ImportedGuide } from '../imported-guide';
import type { RelatedRow } from '../related-guides';

// A guide page's row once its guides have been read
const guidesStatus = ({ guides }: GuideLink): string | null => (guides === null ? null : counted(guides, 'guide'));

interface ImportGuidesProps {
  // Every guide site, in their tabs' order: each has a tab while it's turned on in the settings menu
  sites: GuideSite[];
  // Every site's links and their guides, loaded before the section mounts, so a site shows complete, and at once when
  // it's turned on
  initialLoaded: Record<GuideSiteId, LoadedGuideSite>;
  // On an achievement page the achievement; null on the achievements and DLC pages
  achievement: GuideAchievement | null;
  // The game's achievements sharing a title, loaded before the section mounts where a guide needs them, unless they're
  // slow to come
  initialSharedTitles: SharedTitles;
  // The achievement's versions with guides on the sister sites (its Related Achievements and Trophies rows), read once
  // one of them is turned on
  loadRelatedRows?: () => Promise<RelatedRow[]>;
}

const noRelatedRows = (): Promise<RelatedRow[]> => Promise.resolve([]);

// The links as their guides depend on them: each page, and how many guides it has imported
const pagesKey = (links: GuideLink[]): string => links.map(({ url, guides }) => `${url} ${guides}`).join('\n');

// A site's linked pages with their guides, and the links they were read for (pagesKey)
type ReadPages = { pages: LinkedPage[]; pagesFor: string };

const noMatches: PageMatch[] = [];

// The side column section of a game's achievements, DLC and achievement pages: a tabbed section (like the site's
// Popular Content box) with a tab for each guide site turned on, and none while no site is. On an achievement page, the
// sites' guides go at the top of its solutions in the sites' order, a site's one at a time, and a site's tab asks which
// guide is the achievement's where nothing says
export const ImportGuides = ({
  sites,
  initialLoaded,
  achievement,
  initialSharedTitles,
  loadRelatedRows = noRelatedRows
}: ImportGuidesProps) => {
  const siteLinks = useSiteLinks<GuideSite, GuideLink, ImportedGuide[]>({
    sites,
    initialLinks: Object.fromEntries(Object.entries(initialLoaded).map(([id, { links }]) => [id, links])) as Record<
      GuideSiteId,
      GuideLink[]
    >,
    feature: 'guides',
    read: getImportedGuides,
    importFrom: importGuidesFrom,
    toChanges: (guides) => ({ guides: guides?.length ?? null }),
    logArea: 'import-guides',
    noun: 'guides',
    newLink: (url) => ({ url, guides: null, importing: false }),
    // Any of the site's pages gives the game's guide page, the one link its guides and its review share
    link: (site, value, links) => {
      const guidePage = guidePageFor(site.id, value);
      if (!guidePage) {
        return null;
      }

      const url = importedGuidesKey(guidePage);
      if (!links.some((link) => link.url === url)) {
        saveGuideLinks(site, [...(site.multiple ? links : []), { url, guides: null, importing: false }]);
      }
      return url;
    },
    unlink: (site, _url, links) => saveGuideLinks(site, links),
    // Its guides and picks, once no game links it (checked after this game's links were saved)
    forget: (site, url) => {
      if (!isGuidePageLinked(site.setting, url)) {
        forgetImportedGuides(url).catch(() => undefined);
        forgetPickedGuides(url);
      }
    }
  });
  const { links } = siteLinks;
  const relatedTabs = useRelatedTabs(achievement, loadRelatedRows);
  const picks = pickedGuides.value;
  const shown = sites.filter(({ enabled }) => enabled.value);

  const [read, setRead] = useState(
    () =>
      Object.fromEntries(
        Object.entries(initialLoaded).map(([id, site]) => [id, { pages: site.pages, pagesFor: pagesKey(site.links) }])
      ) as Record<GuideSiteId, ReadPages>
  );

  // The links each site's pages are being read for: a read already started for the same links isn't started again
  const pagesRead = useRef<Partial<Record<GuideSiteId, string>>>({});

  // A site's pages follow its links: a page linked, removed, or its import finished, even while another of its pages
  // imports
  useEffect(() => {
    sites.forEach(({ id }) => {
      const key = pagesKey(links[id]);

      if (key === read[id].pagesFor || key === pagesRead.current[id]) {
        return;
      }

      pagesRead.current[id] = key;
      // Kept only while they're the latest links read: an older read finishing later is dropped
      void readPages(links[id]).then((pages) => {
        if (pagesRead.current[id] === key) {
          setRead((current) => ({ ...current, [id]: { pages, pagesFor: key } }));
        }
      });
    });
  }, [sites, links, read]);

  // The shared titles, read once a page that needs them is imported or its site turned on, if they weren't before
  const [sharedTitles, setSharedTitles] = useState(initialSharedTitles);
  const readTitles =
    sharedTitles === 'reading' && shown.some(({ id }) => needsSharedTitles(read[id].pages, achievement));
  useEffect(() => {
    if (readTitles) {
      void loadSharedTitles().then(setSharedTitles);
    }
  }, [readTitles]);

  // What each site's pages have for the achievement: the same until a page, the achievement, a pick or the shared
  // titles change
  const matches = useMemo(
    () =>
      Object.fromEntries(
        sites.map(({ id }) => [
          id,
          achievement ? matchPages(read[id].pages, achievement, picks, sharedTitles) : noMatches
        ])
      ) as Record<GuideSiteId, PageMatch[]>,
    [sites, read, achievement, picks, sharedTitles]
  );

  // The counts follow the shown sites' pages, not their links: a link changing (an import starting, a page linked
  // before it's read) keeps the last sites while every site's pages are the same
  const nextCounted = shown.map(({ id, guide }) => ({ name: guide.name, pages: read[id].pages }));
  const [counted, setCounted] = useState<CountedSite[]>(nextCounted);
  const sameCounted =
    nextCounted.length === counted.length &&
    nextCounted.every(({ name, pages }, index) => counted[index].name === name && counted[index].pages === pages);
  if (!sameCounted) {
    setCounted(nextCounted);
  }

  return (
    <SiteSection
      class={styles.importGuides}
      sites={sites}
      siteLinks={siteLinks}
      linksList={(site) => ({
        site: site.guide.name,
        status: guidesStatus,
        summary: site.summary,
        askInformation: site.askInformation,
        askLabel: site.askLabel
      })}
      panel={(site, list) => (
        <div class={styles.importGuidesPanel}>
          {list}
          {achievement && (
            <GuideChoices
              site={site.guide.name}
              achievement={achievement}
              matches={matches[site.id]}
              onPick={(url, occurrence) => pickGuide(url, achievement.title, achievement.id, occurrence)}
              onUnpick={(url) => unpickGuide(url, achievement.title, achievement.id)}
            />
          )}
        </div>
      )}
      postsFor={(site) => shownGuides(matches[site.id]).map((guide) => shownGuidePost(site, guide))}
      noun="guide"
      placeList={() => solutionsList(achievement?.title ?? '')}
      after={<GuideCounts sites={sameCounted ? counted : nextCounted} picks={picks} sharedTitles={sharedTitles} />}
      extraTabs={relatedTabs}
      tabOrder={guideTabOrder}
    />
  );
};
