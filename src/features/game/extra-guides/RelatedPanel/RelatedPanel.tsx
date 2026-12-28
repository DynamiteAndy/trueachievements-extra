import { counted } from '@ta-x-lib';

import { GuideLinks, type SiteLink, type SiteLinksWording } from '../../shared';

import type { RelatedGuide, RelatedRow, RelatedSite } from '../related-guides';

// A version's row: what was imported from its page (null: not yet), and its import's state, as a guide site's row
export interface RelatedLink extends SiteLink {
  read: RelatedGuide[] | null;
}

export type RelatedLinks = Record<string, RelatedLink>;

export interface RelatedPanelProps {
  site: RelatedSite;
  // The site's versions with guides, null while they're read
  rows: RelatedRow[] | null;
  // The side column's rows couldn't be read, so there's nothing to say about guides
  unread: boolean;
  links: RelatedLinks;
  onImport: (url: string) => void;
  // Unlinks an imported version, as a guide link's Remove does
  onRemove: (url: string) => void;
}

const guidesText = (count: number): string => counted(count, 'guide');

const wording: SiteLinksWording = { page: "achievement's page", content: 'guides', tab: "achievement's tab" };

// A sister site's tab: the achievement's versions on it with guides, listed as a guide site's pages are, but from the
// page's own rows. TrueAchievements' own versions are fetched
export const RelatedPanel = ({ site, rows, unread, links, onImport, onRemove }: RelatedPanelProps) => {
  const row = (url: string) => (rows ?? []).find(({ href }) => href === url);

  return (
    <GuideLinks
      site={site.label}
      links={(rows ?? []).map(({ href }) => links[href] ?? { url: href, importing: false, read: null })}
      status={({ read }) => read && guidesText(read.length)}
      wording={wording}
      heading="Versions with guides"
      name={({ url }) => row(url)?.name ?? url}
      importLabel={({ url }) => `Import ${guidesText(row(url)?.guides ?? 0)} from ${row(url)?.name}`}
      fetched={site.id === 'trueachievements'}
      summary={
        <>
          This achievement's guides on its other versions at{' '}
          <a href={`https://www.${site.host}/`} target="_blank" rel="noopener noreferrer">
            {site.domain}
          </a>
          , shown at the top of its solutions.
        </>
      }
      empty={
        unread
          ? "Couldn't read the achievement's versions. Reload the page to try again."
          : rows === null
            ? "Reading the achievement's versions…"
            : `None of this achievement's versions on ${site.domain} have guides.`
      }
      onImport={onImport}
      onRemove={onRemove}
    />
  );
};
