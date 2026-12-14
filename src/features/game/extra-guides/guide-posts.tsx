import { mount } from '@ta-x-page';

import type { ComponentChildren } from 'preact';

import { CopiedBody, isWebAddress, type PlacedList, type SectionPost } from '../shared';

import styles from './styles';

import type { ShownGuide } from './guide-site-links';
import type { GuideSite } from './guide-sites';

export interface GuidePostProps {
  // The guide site's name and icon, as the solution's author
  name: string;
  icon: ComponentChildren;
  // The guide on the guide site, kept only where it's a web address (as a guide stored by an older version may not be)
  href: string;
  // e.g. This guide was imported from XboxAchievements.com
  info: ComponentChildren;
  // The guide's text as HTML, cleaned when it was read (links made absolute, anything that could run removed), and
  // again here, as a guide stored by an older version was cleaned less
  guide: string;
  // Who wrote it, shown as a solution's gamer, linking to their profile where the site has one (none for a guide read
  // by an older version, which shows the site's name)
  author?: string;
  authorHref?: string;
  coAuthors?: { name: string; href: string }[];
  // Its comments or votes on the site, as the site's own solutions show theirs
  comments?: number;
  votes?: { up: number; down: number };
}

// A guide imported from a guide site, laid out like the site's own solutions (SitePost): the gamer column (the site's
// logo, its author, where it came from), then its top bar with its comments or votes, and the body
export const guideSolutionPost = ({
  name,
  icon,
  href,
  info,
  guide,
  author,
  authorHref,
  coAuthors,
  comments,
  votes
}: GuidePostProps): SectionPost => {
  const authorLink = authorHref ?? href;
  const hasVotes = (votes || comments !== undefined) && isWebAddress(href);

  return {
    // Ours, though the site's rules lay it out (ul.posts > li): capture mode keeps those rules for it (capture.ts)
    class: styles.importedGuide,
    gamerClass: styles.achievementGuideSolution,
    logo: icon,
    author: author || name,
    authorHref: isWebAddress(authorLink) ? authorLink : undefined,
    coAuthors: coAuthors?.map((other) => ({ ...other, href: isWebAddress(other.href) ? other.href : undefined })),
    info,
    votes: hasVotes
      ? {
          site: name,
          href,
          votes,
          // None yet, or a site without comments (Gamertag Nation's guides): 0, as the site's own solutions show
          comments: { count: comments ?? 0, href }
        }
      : undefined,
    children: <CopiedBody html={guide} baseUrl={href} />
  };
};

// A site's guide for the achievement as one of its solutions
export const shownGuidePost = (site: GuideSite, { guide }: ShownGuide): SectionPost =>
  guideSolutionPost({
    name: site.guide.name,
    icon: site.guide.icon,
    href: guide.href,
    info: site.guide.info,
    guide: guide.guide,
    author: guide.author,
    authorHref: guide.authorHref,
    coAuthors: guide.coAuthors,
    comments: guide.comments,
    votes: guide.votes
  });

// The site's solutions heading and list, as it lays them out (#oSolutions), for an achievement that has none yet. Ours,
// so capture mode keeps the site's rules for them (capture.ts)
const SolutionsList = ({ title }: { title: string }) => (
  <>
    <h2 id="oSolutions" class={`block topmargin ${styles.solutionsHeading}`}>
      How to unlock the {title} achievement
    </h2>
    <ul class={`posts ${styles.solutionsList}`} />
  </>
);

// Where the site puts its solutions, after the first of these it finds: #divDynLb; failing that, the achievement's buttons
const solutionsAfter = ['main #divDynLb', 'main .ach-buttons'];

// The achievement's solutions list, or, where it has none yet, the site's heading and list for them added where the site
// puts them (and taken away again with the last guide)
export const solutionsList = (title: string): PlacedList | null => {
  const existing = document.querySelector('ul.posts');
  if (existing) {
    return { list: existing };
  }

  const after = solutionsAfter.map((selector) => document.querySelector(selector)).find(Boolean);
  if (!after?.parentElement) {
    return null;
  }

  const added = mount(<SolutionsList title={title} />, after.parentElement, after.nextElementSibling);
  const list = added.nodes.find((node): node is Element => node instanceof Element && node.matches('ul.posts'));
  return list ? { list, remove: added.unmount } : null;
};
