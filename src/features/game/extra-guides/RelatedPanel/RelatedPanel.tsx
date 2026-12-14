import { counted } from '@ta-x-lib';
import { AskLoaderStyles, clickOnEnterOrSpace, Close, EditableHeader, linkAction, Loader } from '@ta-x-ui';

import { guideSitesStyles, type SiteLink } from '../../shared';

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
  onImport: (row: RelatedRow) => void;
  // Unlinks an imported version, as a guide link's Remove does
  onRemove: (row: RelatedRow) => void;
}

const guidesText = (count: number): string => counted(count, 'guide');

// A sister site's tab: the achievement's versions on it with guides, each imported when the user asks. While one
// imports, and once one fails, it says so as a guide site's tab does: TrueAchievements' own versions are fetched, so
// there's no tab to look in
export const RelatedPanel = ({ site, rows, unread, links, onImport, onRemove }: RelatedPanelProps) => {
  const shown = (rows ?? []).map((row) => links[row.href]).filter((link) => link !== undefined);
  const importing = shown.filter((link) => link.importing);
  const failed = importing.length === 0 && shown.some((link) => link.failed);
  const inTab = site.id !== 'trueachievements';

  return (
    <div class={guideSitesStyles.guideLinks}>
      <div class={guideSitesStyles.guideLinksStatus} aria-live="polite">
        {importing.length !== 0 && inTab ? (
          <div class={AskLoaderStyles.articleLoader}>
            <Loader />
            <p class="small">
              {importing.some(({ slow }) => slow)
                ? "This is taking a while: check the achievement's tab, or open its page yourself and close that tab."
                : `${site.label} doesn't let me fetch its guides, so I'm reading them from the achievement's page in a new tab. If it doesn't finish, switch to that tab: ${site.label} may want you to confirm you're not a bot.`}
            </p>
          </div>
        ) : (
          failed && (
            <p class="small">
              {inTab
                ? "Nothing was read from the achievement's page. Import tries again, or open its page yourself, then reload this page."
                : "Nothing was read from the achievement's page. Import tries again."}
            </p>
          )
        )}
      </div>
      <p>
        This achievement's guides on its other versions at{' '}
        <a href={`https://www.${site.host}/`} target="_blank" rel="noopener noreferrer">
          {site.domain}
        </a>
        , shown at the top of its solutions.
      </p>
      <EditableHeader label="Versions with guides" icon={null} actionTitle="" />
      {unread ? (
        <p class="small">Couldn't read the achievement's versions. Reload the page to try again.</p>
      ) : rows === null ? (
        <p class="small">Reading the achievement's versions…</p>
      ) : rows.length === 0 ? (
        <p class="small">None of this achievement's versions on {site.domain} have guides.</p>
      ) : (
        <ul class={guideSitesStyles.guideLinksList}>
          {rows.map((row) => {
            const link = links[row.href];

            return (
              <li key={row.href}>
                <a href={row.href} target="_blank" rel="noopener noreferrer">
                  {row.name}
                </a>
                {/* Read out as it changes (Importing…, then its status), and focused once Import goes from under it */}
                <span aria-live="polite" tabIndex={-1}>
                  {link?.importing ? (
                    link.waiting ? (
                      'Waiting…'
                    ) : (
                      'Importing…'
                    )
                  ) : link?.read ? (
                    guidesText(link.read.length)
                  ) : (
                    <a
                      href="#"
                      role="button"
                      aria-label={`Import ${guidesText(row.guides)} from ${row.name}`}
                      onClick={(event) => {
                        const statusText = event.currentTarget.parentElement;
                        linkAction(() => onImport(row))(event);
                        statusText?.focus();
                      }}
                      onKeyDown={clickOnEnterOrSpace}
                    >
                      Import
                    </a>
                  )}
                </span>
                {link?.read && (
                  <a
                    href="#"
                    role="button"
                    title="Remove"
                    aria-label={`Remove ${row.name}`}
                    data-remove=""
                    onClick={(event) => {
                      const statusText = event.currentTarget.previousElementSibling;
                      linkAction(() => onRemove(row))(event);
                      (statusText as HTMLElement | null)?.focus();
                    }}
                    onKeyDown={clickOnEnterOrSpace}
                  >
                    <Close />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
