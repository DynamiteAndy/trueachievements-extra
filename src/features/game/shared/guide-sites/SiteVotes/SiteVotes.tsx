import { counted } from '@ta-x-lib';
import { Comments, ThumbsDown, ThumbsUp } from '@ta-x-ui';

import styles from '../styles';

export interface SiteVotesProps {
  // The site's name, for the buttons' titles
  site: string;
  // The guide or review on the site, where it's voted on
  href: string;
  // Its votes there, where the site has them
  votes?: { up: number; down: number };
  // How many comments it has there, where the site has them, and where they are
  comments?: { count: number; href: string };
}

// A copied guide's or review's votes and comments on its site, drawn as a TrueAchievements post's own buttons in its
// top bar (a.pos, a.neg and a.cmt), each opening it on the site, where it's voted on and commented
export const SiteVotes = ({ site, href, votes, comments }: SiteVotesProps) => (
  <>
    {votes && (
      <>
        <a class="pos" href={href} target="_blank" rel="noopener noreferrer" title={`Up votes on ${site}`}>
          <ThumbsUp class={styles.siteIcon} /> {votes.up}
        </a>
        <a class="neg" href={href} target="_blank" rel="noopener noreferrer" title={`Down votes on ${site}`}>
          <ThumbsDown class={styles.siteIcon} /> {votes.down}
        </a>
      </>
    )}
    {comments && (
      <a
        class="cmt"
        href={comments.href}
        target="_blank"
        rel="noopener noreferrer"
        title={counted(comments.count, 'comment')}
      >
        <Comments class={styles.siteIcon} /> {comments.count}
      </a>
    )}
  </>
);
