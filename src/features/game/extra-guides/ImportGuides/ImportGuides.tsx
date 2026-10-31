import { applyLive } from '@ta-x-storage';
import { AskLoader, useTabs } from '@ta-x-ui';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';

import { TabbedSection, type GuideLink, type GuideSiteId } from '../../shared';
import { GuideCounts, type CountedSite } from '../guide-counts';
import { matchPages, readPages, shownGuides } from '../guide-site-links';
import { GuideChoices } from '../GuideChoices';
import { GuideSitePanel } from '../GuideSitePanel';
import { ImportedSolutions } from '../ImportedSolutions';
import { pickedGuides, pickGuide, unpickGuide } from '../picked-guides';
import styles from '../styles';

import type { GuideAchievement } from '../guide-matching';
import type { LoadedGuideSite, PageMatch } from '../guide-site-links';
import type { GuideSite } from '../guide-sites';

interface ImportGuidesProps {
  // Every guide site, in their tabs' order: each has a tab while it's turned on in the settings menu
  sites: GuideSite[];
  // Every site's links and their guides, loaded before the section mounts, so a site shows complete, and at once when
  // it's turned on
  initialLoaded: Record<GuideSiteId, LoadedGuideSite>;
  // On an achievement page the achievement; null on the achievements and DLC pages
  achievement: GuideAchievement | null;
}

// A tab turned off mid-import lost the import's result with its state: back on, the page offers Import again rather
// than "Importing…" for good
const startingLinks = (links: GuideLink[]): GuideLink[] =>
  links.some(({ importing }) => importing) ? links.map((link) => ({ ...link, importing: false })) : links;

// The links as their guides depend on them: each page, and how many guides it has imported
const pagesKey = (links: GuideLink[]): string => links.map(({ url, guides }) => `${url} ${guides}`).join('\n');

// A site as loaded, with the links its pages were read for (pagesFor)
type ShownGuideSite = LoadedGuideSite & { pagesFor: string };

const noMatches: PageMatch[] = [];

// The side column section of a game's achievements, DLC and achievement pages: a tabbed section (like the site's
// Popular Content box) with a tab for each guide site turned on, and none while no site is. On an achievement page, the
// sites' guides go at the top of its solutions in the sites' order, and a site's tab asks which guide is the
// achievement's where several share its title. The sites' settings apply live (read with .value): a site turned on gets
// its tab and guides at once (every site was loaded first), one turned off loses them, and removing the selected tab
// selects the first left
export const ImportGuides = ({ sites, initialLoaded, achievement }: ImportGuidesProps) => {
  const [loaded, setLoaded] = useState(
    () =>
      Object.fromEntries(
        Object.entries(initialLoaded).map(([id, site]) => [id, { ...site, pagesFor: pagesKey(site.links) }])
      ) as Record<GuideSiteId, ShownGuideSite>
  );
  const picks = pickedGuides.value;

  const shown = sites.filter(({ enabled }) => enabled.value);

  const tabs = useTabs(shown[0]?.id ?? '');
  const { select } = tabs;
  const selected = shown.some(({ id }) => id === tabs.selected) ? tabs.selected : (shown[0]?.id ?? '');

  // Registered before the next paint, and gone with the section (a useEffect cleanup runs after the next paint)
  useLayoutEffect(() => applyLive(...sites.map(({ enabled }) => enabled)), [sites]);

  // Each site's tab hands up its links as they change, so a site turned off and on again comes back as it was left.
  // The same every render, so the tabs' effects don't re-run
  const onLinks = useMemo(
    () =>
      Object.fromEntries(
        sites.map(({ id }) => [
          id,
          (links: GuideLink[]) =>
            setLoaded((current) =>
              current[id].links === links ? current : { ...current, [id]: { ...current[id], links } }
            )
        ])
      ),
    [sites]
  );

  // The links each site's pages are being read for: a read already started for the same links isn't started again
  const pagesRead = useRef<Partial<Record<GuideSiteId, string>>>({});

  // A site's pages follow its links: a page linked, removed, or its import finished, even while another of its pages
  // imports
  useEffect(() => {
    sites.forEach(({ id }) => {
      const { links, pagesFor } = loaded[id];
      const key = pagesKey(links);

      if (key === pagesFor || key === pagesRead.current[id]) {
        return;
      }

      pagesRead.current[id] = key;
      void readPages(links).then((pages) =>
        setLoaded((current) =>
          pagesKey(current[id].links) === key ? { ...current, [id]: { ...current[id], pages, pagesFor: key } } : current
        )
      );
    });
  }, [sites, loaded]);

  // What each site's pages have for the achievement: the same until a page, the achievement or a pick changes
  const matches = useMemo(
    () =>
      Object.fromEntries(
        sites.map(({ id }) => [id, achievement ? matchPages(loaded[id].pages, achievement, picks) : noMatches])
      ) as Record<GuideSiteId, PageMatch[]>,
    [sites, loaded, achievement, picks]
  );

  // The same until a shown site or a guide changes, so the solutions aren't redrawn every render
  const shownIds = shown.map(({ id }) => id).join(' ');
  const solutions = useMemo(
    () =>
      sites.flatMap((site) => {
        const guides = shownGuides(matches[site.id]);
        return guides.length !== 0 && shownIds.split(' ').includes(site.id) ? [{ site, guides }] : [];
      }),
    [sites, shownIds, matches]
  );
  // The counts follow the shown sites' pages, not their links: a link changing (an import starting, a page linked
  // before it's read) keeps the last sites while every site's pages are the same
  const nextCounted = sites
    .filter(({ id }) => shownIds.split(' ').includes(id))
    .map(({ id, guide }) => ({ name: guide.name, pages: loaded[id].pages }));
  const [counted, setCounted] = useState<CountedSite[]>(nextCounted);
  const sameCounted =
    nextCounted.length === counted.length &&
    nextCounted.every(({ name, pages }, index) => counted[index].name === name && counted[index].pages === pages);
  if (!sameCounted) {
    setCounted(nextCounted);
  }
  const countedSites = sameCounted ? counted : nextCounted;

  if (shown.length === 0) {
    return null;
  }

  return (
    <>
      <TabbedSection
        class={styles.importGuides}
        selected={selected}
        onSelect={select}
        tabGroupId={tabs.tabGroupId}
        tabs={shown.map((site) => ({
          id: site.id,
          label: site.label,
          content: (
            <AskLoader status="loaded">
              <GuideSitePanel
                site={site}
                initialLinks={startingLinks(loaded[site.id].links)}
                onLinks={onLinks[site.id]}
              />
              {achievement && (
                <GuideChoices
                  site={site.guide.name}
                  achievement={achievement}
                  matches={matches[site.id]}
                  onPick={(url, occurrence) => pickGuide(url, achievement.title, achievement.id, occurrence)}
                  onUnpick={(url) => unpickGuide(url, achievement.title, achievement.id)}
                />
              )}
            </AskLoader>
          )
        }))}
      />
      <ImportedSolutions solutions={solutions} />
      <GuideCounts sites={countedSites} picks={picks} />
    </>
  );
};
