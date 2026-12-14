import { type ComponentChildren, Fragment } from 'preact';

import { SitePagination, type SitePaginationProps } from '../SitePagination';
import { SiteVotes, type SiteVotesProps } from '../SiteVotes';
import styles from '../styles';

// Someone who wrote it, linking to their page on the site where it's known
interface PostAuthor {
  name: string;
  href?: string;
}

export interface SitePostProps {
  // The li's classes, and its gamer column's
  class?: string;
  gamerClass: string;
  // The site's logo, for the gamer's avatar
  logo: ComponentChildren;
  // Who wrote it, linking to their page on the site where it's known
  author: string;
  authorHref?: string;
  // Who wrote it with them
  coAuthors?: PostAuthor[];
  // Under the author: where it was imported from, and its date where there is one
  info: ComponentChildren;
  // Its votes and comments on the site, where it has them
  votes?: SiteVotesProps;
  // Steps through the site's copied posts, when it has several
  pagination?: SitePaginationProps;
  // The post's body
  children: ComponentChildren;
}

const AuthorLink = ({ name, href }: PostAuthor) => (
  <a href={href} target="_blank" rel="nofollow noopener noreferrer">
    {name}
  </a>
);

// A guide or review copied from a guide site, laid out as one of TrueAchievements' own posts (an li of its ul.posts): the
// gamer column (the site's logo, the author, where it came from), then the article: its top bar, with its votes and
// comments and the site's pagination (and its line under it) only where there are any, and its body. The author's page
// opens in a tab of its own, as every link to the sites does
export const SitePost = ({
  class: classes,
  gamerClass,
  logo,
  author,
  authorHref,
  coAuthors = [],
  info,
  votes,
  pagination,
  children
}: SitePostProps) => (
  <li class={classes}>
    <div class={`gamer ${gamerClass}`}>
      {logo}
      {coAuthors.length > 0 ? (
        <div class={styles.postAuthors}>
          <AuthorLink name={author} href={authorHref} />
          {coAuthors.map((coAuthor) => (
            <Fragment key={coAuthor.name}>
              {', '}
              <AuthorLink {...coAuthor} />
            </Fragment>
          ))}
        </div>
      ) : (
        <AuthorLink name={author} href={authorHref} />
      )}
      <div class="info">{info}</div>
    </div>
    <article>
      {(votes || pagination) && (
        <div class="info">
          {votes && <SiteVotes {...votes} />}
          {pagination && <SitePagination {...pagination} />}
        </div>
      )}
      {children}
    </article>
  </li>
);
