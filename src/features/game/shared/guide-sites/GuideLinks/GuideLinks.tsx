import {
  AskForm,
  AskLoaderStyles,
  clickOnEnterOrSpace,
  Close,
  EditableHeader,
  linkAction,
  Loader,
  Pencil,
  Plus,
  showToast
} from '@ta-x-ui';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';

import type { ComponentChildren } from 'preact';

import styles from '../styles';

// One of a game's pages on a guide site (a guide page, or a review page), and whether it's being imported
export interface SiteLink {
  url: string;
  importing: boolean;
  // Waiting for another of the site's pages to finish importing first
  waiting?: boolean;
  // Still importing after a while, so the list says where to look
  slow?: boolean;
  // Its last import ended with nothing read (it gave up, or its tab was closed first)
  failed?: boolean;
}

// One of a game's guide pages, and how many guides were read from it (null if they haven't been yet)
export interface GuideLink extends SiteLink {
  guides: number | null;
}

// What the list says about its pages: what one is (a guide page), what's read from it (guides), and the tab that
// reads it (the guide tab)
export interface SiteLinksWording {
  page: string;
  content: string;
  tab: string;
}

const guideWording: SiteLinksWording = { page: 'guide page', content: 'guides', tab: 'guide tab' };

export interface GuideLinksProps<Link extends SiteLink> {
  // The guide site's name, e.g. PlaystationTrophies
  site: string;
  links: Link[];
  // A page's status once it's been read (e.g. 46 guides), or null if it hasn't been, which offers Import
  status: (link: Link) => ComponentChildren;
  wording?: SiteLinksWording;
  // What the rows are, e.g. "Linked guide pages"
  heading?: string;
  // A row's link text, its page's path unless given, and what its Import says to a screen reader
  name?: (link: Link) => string;
  importLabel?: (link: Link) => string;
  // Its pages are fetched rather than read in a tab, so there's no tab to look in
  fetched?: boolean;
  // Shown in the rows' place while a list without a form has none
  empty?: ComponentChildren;
  // Whether a game can link several pages (a collection split across games); otherwise adding replaces the link
  multiple?: boolean;
  // What the tab is for, shown above the linked pages
  summary?: ComponentChildren;
  askInformation?: ComponentChildren;
  // The field's label
  askLabel?: string;
  // Called with what was typed; false if it isn't one of the site's pages for a game. Left out, the site's page lists
  // the rows: there's no form, and a removed one stays, offering Import again
  onAdd?: (url: string) => boolean;
  onRemove: (url: string) => void;
  onImport: (url: string) => void;
}

// The page's path on the guide site, e.g. metal-gear-solid-2-hd/guide/
const shortUrl = (url: string): string => new URL(url).pathname.replace(/^\/game\//, '');

// A site's pages for this game, each with its status and Import: a guide site's linked ones, with a field (behind +)
// to add another, or a sister site's versions of the achievement, which its page lists
export const GuideLinks = <Link extends SiteLink>({
  site,
  links,
  status,
  wording = guideWording,
  heading = `Linked ${wording.page}s`,
  name = ({ url }) => shortUrl(url),
  importLabel,
  fetched = false,
  empty,
  multiple = false,
  summary,
  askInformation,
  askLabel = '',
  onAdd,
  onRemove,
  onImport
}: GuideLinksProps<Link>) => {
  const [adding, setAdding] = useState(false);
  const showForm = onAdd !== undefined && (links.length === 0 || adding);
  const panelRef = useRef<HTMLDivElement>(null);
  // The row just removed, so the focus can go to what's there now (it went with the row's ×)
  const removedAtRef = useRef<number | null>(null);
  // The first page was just added: its form goes, with the focus in it, so the focus goes to the new row's status
  const firstAddedRef = useRef(false);

  useLayoutEffect(() => {
    if (firstAddedRef.current && panelRef.current) {
      firstAddedRef.current = false;
      panelRef.current.querySelector<HTMLElement>(`.${styles.guideLinksList} span[tabindex="-1"]`)?.focus();
      return;
    }

    if (removedAtRef.current === null || !panelRef.current) {
      return;
    }

    const removes = [...panelRef.current.querySelectorAll<HTMLElement>(`.${styles.guideLinksList} [data-remove]`)];
    const next =
      removes[Math.min(removedAtRef.current, removes.length - 1)] ??
      panelRef.current.querySelector<HTMLElement>('[role="button"], input[type="text"]');
    removedAtRef.current = null;
    next?.focus();
  }, [links]);

  // The form clears its field once a page is added (true)
  const add = (url: string): boolean => {
    if (url === '' || !onAdd) {
      return false;
    }

    // Set before onAdd, as a feature that re-renders straight away runs the effect inside it
    firstAddedRef.current = links.length === 0;

    if (!onAdd(url)) {
      firstAddedRef.current = false;
      // The field keeps what was typed, so without this nothing says why it wasn't added. The toast is read out
      showToast({ text: `That isn't a game's ${wording.page} on ${site}`, type: 'warning' });
      return false;
    }

    setAdding(false);
    return true;
  };

  const importing = links.filter((link) => link.importing);
  const failed = importing.length === 0 && links.some((link) => link.failed);
  const inTab = importing.length !== 0 && !fetched;

  return (
    <div ref={panelRef} class={styles.guideLinks}>
      {(links.length !== 0 || !onAdd) && (
        <>
          {/* While a page imports, the loader and where it's being read take the summary's place, and where to look
              once it runs on; then what happened, when nothing was read. Read out as they change: the region is there
              before its text, as one added with its text isn't announced. The summary is outside it, so it isn't read
              out each time an import ends */}
          <div class={styles.guideLinksStatus} aria-live="polite">
            {inTab ? (
              <div class={AskLoaderStyles.articleLoader}>
                <Loader />
                <p class="small">
                  {importing.some(({ slow }) => slow)
                    ? `This is taking a while: check the ${wording.tab}, or open the ${wording.page} yourself and close that tab.`
                    : `${site} doesn't let me fetch its ${wording.content}, so I'm reading them from the ${wording.page} in a new tab. If it doesn't finish, switch to that tab: ${site} may want you to confirm you're not a bot.`}
                </p>
              </div>
            ) : (
              failed && (
                <p class="small">
                  Nothing was read from the {wording.page}. Import tries again
                  {!fetched && `, or open the ${wording.page} yourself, then reload this page`}.
                </p>
              )
            )}
          </div>
          {!inTab && !failed && summary && <p>{summary}</p>}
          <EditableHeader
            label={heading}
            icon={multiple ? <Plus /> : <Pencil />}
            actionTitle={multiple ? `Add a ${site} ${wording.page}` : `Change the ${site} ${wording.page}`}
            onAction={showForm || !onAdd ? undefined : () => setAdding(true)}
          />
          {links.length === 0 ? (
            <p class="small">{empty}</p>
          ) : (
            <ul class={styles.guideLinksList}>
              {links.map((link, index) => {
                const { url } = link;
                const read = link.importing ? null : status(link);

                return (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {name(link)}
                    </a>
                    {/* Read out as it changes (Importing…, then its status), and focused once Import goes from under it */}
                    <span aria-live="polite" tabIndex={-1}>
                      {link.importing ? (
                        link.waiting ? (
                          'Waiting…'
                        ) : (
                          'Importing…'
                        )
                      ) : read === null ? (
                        <a
                          href="#"
                          role="button"
                          aria-label={importLabel?.(link)}
                          onClick={(event) => {
                            const statusText = event.currentTarget.parentElement;
                            linkAction(() => onImport(url))(event);
                            statusText?.focus();
                          }}
                          onKeyDown={clickOnEnterOrSpace}
                        >
                          Import
                        </a>
                      ) : (
                        read
                      )}
                    </span>
                    {(onAdd || read !== null) && (
                      <a
                        href="#"
                        role="button"
                        title="Remove"
                        aria-label={`Remove ${name(link)}`}
                        data-remove=""
                        // Its own handler, not linkAction: a callback passed to it that sets a ref trips lint's react(refs)
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          if (onAdd) {
                            removedAtRef.current = index;
                          } else {
                            (event.currentTarget.previousElementSibling as HTMLElement | null)?.focus();
                          }
                          onRemove(url);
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
        </>
      )}
      {showForm && (
        <AskForm
          // Once there are links the summary above says what the tab is for, so adding another needs no more text
          info={links.length === 0 ? askInformation : undefined}
          label={askLabel}
          buttonText={links.length === 0 ? 'Save' : multiple ? 'Add' : 'Change'}
          onSubmit={add}
          // Opened by + or the pencil, it can be closed again without adding; the first link's form, shown while
          // there are none, has nothing to go back to
          onCancel={adding ? () => setAdding(false) : undefined}
        />
      )}
    </div>
  );
};
