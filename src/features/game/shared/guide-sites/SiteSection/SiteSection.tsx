import { AskLoader } from '@ta-x-ui';
import { useMemo } from 'preact/hooks';

import type { ComponentChildren } from 'preact';

import { GuideLinks, type GuideLinksProps, type SiteLink } from '../GuideLinks';
import { SitePosts, type PlacedList, type SectionPost } from '../PostList';
import { useShownPosts } from '../shown-posts';
import { useSiteTabs } from '../site-tabs';
import { TabbedSection } from '../TabbedSection';

import type { SectionSite, SiteLinks } from '../site-links';
import type { TabSite } from '../site-tabs';

// A site's list of links as its feature words it
type SiteLinksList<Link extends SiteLink> = Pick<
  GuideLinksProps<Link>,
  'site' | 'status' | 'wording' | 'summary' | 'askInformation' | 'askLabel'
>;

// Tabs of the feature's own after the sites' (Extra Guides' related versions): their sites (the same list each render),
// and each one's content and posts
export type ExtraTabSite = TabSite & { label: string };
export interface ExtraTabs {
  sites: ExtraTabSite[];
  content: (site: ExtraTabSite) => ComponentChildren;
  posts: (site: ExtraTabSite) => SectionPost[];
}

interface SiteSectionProps<Site extends SectionSite, Link extends SiteLink> {
  // The section's class
  class: string;
  // Every site, in their tabs' order: each has a tab while it's turned on
  sites: Site[];
  // Each site's links (useSiteLinks)
  siteLinks: SiteLinks<Site, Link>;
  // How a site's tab lists its links
  linksList: (site: Site) => SiteLinksList<Link>;
  // A site's tab: its list of links (given), and anything of the feature's around it, for its post on show (`page`)
  panel?: (site: Site, links: ComponentChildren, page: number) => ComponentChildren;
  // Each site's copied posts, one on show at a time, with the site's pagination when it has several
  postsFor: (site: Site) => SectionPost[];
  // What's paged through
  noun: 'guide' | 'review';
  // The site's list the posts go at the top of (PostList)
  placeList: () => PlacedList | null;
  // Before the section, given whether any site's post is on show; and after it
  before?: (anyShown: boolean) => ComponentChildren;
  after?: ComponentChildren;
  // Tabs of the feature's own, each turned on by its setting
  extraTabs?: ExtraTabs;
  // Every tab's id in the order the tabs (and their posts) go; without it the sites' tabs go first, then the feature's
  tabOrder?: readonly string[];
}

const noExtraSites: ExtraTabSite[] = [];

const inOrder = <Tab extends TabSite>(tabs: Tab[], order: readonly string[] | undefined): Tab[] =>
  order ? tabs.toSorted((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) : tabs;

// The side column section shared by a game's Extra Guides and Extra Reviews: a tabbed section with a tab for each site
// turned on (none while no site is), each with its linked pages, and every site's copied post at the top of the main
// column's list, in the sites' order, one a site at a time. Each feature gives its own posts, its tabs' wording and what
// goes around them
export const SiteSection = <Site extends SectionSite, Link extends SiteLink>({
  class: classes,
  sites,
  siteLinks,
  linksList,
  panel = (_site, links) => links,
  postsFor,
  noun,
  placeList,
  before,
  after,
  extraTabs,
  tabOrder
}: SiteSectionProps<Site, Link>) => {
  const extraSites = extraTabs?.sites ?? noExtraSites;
  const tabSites = useMemo<(Site | ExtraTabSite)[]>(
    () => inOrder([...sites, ...extraSites], tabOrder),
    [sites, extraSites, tabOrder]
  );
  const tabs = useSiteTabs(tabSites);
  const shownPosts = useShownPosts();
  const { selected } = tabs;

  if (!selected) {
    return null;
  }

  // One of the feature's sites (not one of its own tabs)
  const isLinkSite = (site: Site | ExtraTabSite): site is Site => !extraSites.includes(site);
  const posts = tabs.shown.map((site) => ({
    id: site.id,
    label: site.label,
    posts: isLinkSite(site) ? postsFor(site) : (extraTabs?.posts(site) ?? [])
  }));

  return (
    <>
      {before?.(posts.some(({ posts: sitePosts }) => sitePosts.length !== 0))}
      <TabbedSection
        class={classes}
        selected={selected.id}
        onSelect={tabs.select}
        tabGroupId={tabs.tabGroupId}
        tabs={tabs.shown.map((site, index) => ({
          id: site.id,
          label: site.label,
          content: !isLinkSite(site) ? (
            extraTabs?.content(site)
          ) : (
            <AskLoader status="loaded">
              {panel(
                site,
                <GuideLinks
                  {...linksList(site)}
                  links={siteLinks.links[site.id as Site['id']]}
                  multiple={site.multiple}
                  onAdd={(value) => siteLinks.add(site, value)}
                  onRemove={(url) => siteLinks.remove(site, url)}
                  onImport={(url) => siteLinks.importLink(site, url)}
                />,
                shownPosts.pageOf(site.id, posts[index].posts.length)
              )}
            </AskLoader>
          )
        }))}
      />
      <SitePosts sites={posts} noun={noun} placeList={placeList} shownPosts={shownPosts} />
      {after}
    </>
  );
};
