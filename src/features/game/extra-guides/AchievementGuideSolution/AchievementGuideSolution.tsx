import type { ComponentChildren } from 'preact';

import { CopiedBody, isWebAddress, SitePagination, SiteVotes, type SitePaginationProps } from '../../shared';
import styles from '../styles';

interface AchievementGuideSolutionProps {
  // The guide site's name and icon, as the solution's author
  name: string;
  icon: ComponentChildren;
  // The guide on the guide site, kept only where it's a web address (as a guide stored by an older version may not be)
  href: string;
  // e.g. This guide was imported from XboxAchievements.com
  info: string;
  // The guide's text as HTML, cleaned when it was read (links made absolute, anything that could run removed), and
  // again here, as a guide stored by an older version was cleaned less
  guide: string;
  // Who wrote it, shown as a solution's gamer, linking to their profile where the site has one (none for a guide read
  // by an older version, which shows the site's name)
  author?: string;
  authorHref?: string;
  // Its comments or votes on the site, as the site's own solutions show theirs
  comments?: number;
  votes?: { up: number; down: number };
  // Steps through the site's guides for the achievement when it has several (one per linked guide page)
  pagination?: Omit<SitePaginationProps, 'noun'>;
}

// A guide imported from a guide site, laid out like the site's own solutions: the gamer column (the site's logo, its
// author, where it came from), then its top bar with its comments or votes and the site's pagination, and the body
export const AchievementGuideSolution = ({
  name,
  icon,
  href,
  info,
  guide,
  author,
  authorHref,
  comments,
  votes,
  pagination
}: AchievementGuideSolutionProps) => {
  const authorLink = authorHref ?? href;
  const hasVotes = (votes || comments !== undefined) && isWebAddress(href);

  return (
    <li>
      <div class={`gamer ${styles.achievementGuideSolution}`}>
        {icon}
        <a href={isWebAddress(authorLink) ? authorLink : undefined} rel="nofollow" data-tlite="">
          {author || name}
        </a>
        <div class="info">{info}</div>
      </div>
      <article>
        {(hasVotes || pagination) && (
          <div class="info">
            {hasVotes && (
              <SiteVotes
                site={name}
                href={href}
                votes={votes}
                // None yet, or a site without comments (Gamertag Nation's guides): 0, as the site's own solutions show
                comments={{ count: comments ?? 0, href }}
              />
            )}
            {pagination && <SitePagination {...pagination} noun="guide" />}
          </div>
        )}
        <CopiedBody html={guide} baseUrl={href} />
      </article>
    </li>
  );
};
