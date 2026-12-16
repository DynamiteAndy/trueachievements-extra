import { mount } from '@ta-x-page';
import { sitePiece } from '@ta-x-storybook';
import achievementPage from '@ta-x-test-views/achievement-page/did-everybody-see-that.html?raw';
import gamertagNationGears from '@ta-x-test-views/gamertag-nation-guides/gears-of-war.html?raw';
import gamertagNationLegoPirates from '@ta-x-test-views/gamertag-nation-guides/lego-pirates.html?raw';
import playstationTrophiesGForce from '@ta-x-test-views/playstation-trophies-guide/g-force-author.html?raw';
import psnProfilesTunicHighlights from '@ta-x-test-views/psnprofiles-guide/tunic-highlights.html?raw';
import psnProfilesTunic from '@ta-x-test-views/psnprofiles-guide/tunic.html?raw';
import xboxAchievementsGears from '@ta-x-test-views/xbox-achievements-guide/gears-of-war.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { SitePost, type GuideSiteId, type SitePaginationProps } from '../shared';

import { guideSolutionPost, type GuidePostProps } from './guide-posts';
import { guideSites } from './guide-sites';

type Props = GuidePostProps & { pagination?: SitePaginationProps };

// The site's first solution on a captured achievement page (Did everybody see that? in LEGO Pirates of the
// Caribbean), to compare ours with, where the page has it: its solutions list in the page's main column
const siteSolution = sitePiece(achievementPage, 'main > ul.posts > li.solution');

// A guide site's solution for an achievement, as the section gives it (shownGuidePost): the site's name, logo and info, and its
// guide read from a captured guide page by the site's own reader, with its author and its comments or votes
const solutionFrom = (id: GuideSiteId, url: string, html: string, title: string): Props & { label: string } => {
  const site = guideSites.find((guideSite) => guideSite.id === id) ?? guideSites[0];
  const guide = site
    .getGuides(new DOMParser().parseFromString(html, 'text/html'), url)
    .find((candidate) => candidate.title === title);

  return {
    label: site.label,
    name: site.guide.name,
    icon: site.guide.icon,
    info: site.guide.info,
    href: guide?.href ?? url,
    guide: guide?.guide ?? '',
    author: guide?.author,
    authorHref: guide?.authorHref,
    comments: guide?.comments,
    votes: guide?.votes
  };
};

// At the top of the achievement's solutions, as the section adds it, before the site's own solution
const Solutions = ({ pagination, ...guide }: Props) => {
  const page = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const list = page.current?.querySelector('ul.posts');
    return list
      ? mount(<SitePost {...guideSolutionPost(guide)} pagination={pagination} />, list, list.firstChild).unmount
      : undefined;
  });

  return <div ref={page} class="main middle" dangerouslySetInnerHTML={{ __html: siteSolution }} />;
};

// Each site's guide for an achievement, with its author: Inconceivable! in Gears of War (Gamertag Nation, its member and
// votes), Prison Breakout in Gears of War (XboxAchievements, its comments), Distinguished Service Medal in G-Force
// (PlaystationTrophies), A Stick! in Tunic (PSNProfiles, its pictures and PlayStation buttons); Bring it to the wrong fight in
// Tunic's other guide (PSNProfiles, its authors' coloured highlights, kept readable in either theme); and Did everybody see
// that? in LEGO Pirates of the Caribbean, captured before the sites' authors and votes were read, as a guide read by an
// older version shows (the site's name, no top bar), with one of Gamertag Nation's controller button images
const guides = {
  gamertagNation: solutionFrom(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/gears-of-war/guides/',
    gamertagNationGears,
    'Inconceivable!'
  ),
  xboxAchievements: solutionFrom(
    'xbox-achievements',
    'https://www.xboxachievements.com/game/gears-of-war/guide/',
    xboxAchievementsGears,
    'Prison Breakout'
  ),
  playstationTrophies: solutionFrom(
    'playstation-trophies',
    'https://www.playstationtrophies.org/game/g-force/guide/',
    playstationTrophiesGForce,
    'Distinguished Service Medal'
  ),
  olderGuide: solutionFrom(
    'gamertag-nation',
    'https://www.gamertagnation.com/game/lego-pirates-of-the-caribbean/guides/',
    gamertagNationLegoPirates,
    'Did everybody see that?'
  ),
  psnProfiles: solutionFrom(
    'psnprofiles',
    'https://psnprofiles.com/guide/24224-tunic-trophy-guide',
    psnProfilesTunic,
    'A Stick!'
  ),
  colouredHighlights: solutionFrom(
    'psnprofiles',
    'https://psnprofiles.com/guide/24344-tunic-trophy-guide',
    psnProfilesTunicHighlights,
    'Bring it to the wrong fight'
  )
};

// One of the guide sites' videos, which YouTubeVideo plays like the site's own (no captured guide page kept its
// videos: the placeholder is the one the guide page specs read)
const video = '<p><div class="lazyYT" data-youtube-id="o0Qif-aGLIM"></div></p>';

export type StoryArgs = { site: keyof typeof guides; withVideo: boolean; paged: boolean };

// The site's guide comes from its control, whether a video follows it, and whether the site has several guides for the
// achievement (its pagination, on the first; the section pages through them)
const meta = {
  title: 'Game/Extra Guides/GuidePost',
  render: ({ site, withVideo, paged }: StoryArgs) => {
    const { label, ...props } = guides[site];

    return (
      <Solutions
        {...props}
        guide={withVideo ? `${props.guide}${video}` : props.guide}
        pagination={paged ? { page: 0, pages: 2, noun: 'guide', site: label, onPage: () => undefined } : undefined}
      />
    );
  },
  // Drawn with the page's captured CSS, as the live page draws its solutions
  parameters: { sitePage: achievementPage },
  args: { site: 'gamertagNation', withVideo: false, paged: false } as StoryArgs,
  argTypes: { site: { control: 'inline-radio', options: Object.keys(guides) } }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

// Gamertag Nation's guide, with its member and votes
export const GamertagNation: Story = {};

// XboxAchievements' guide, with its comments
export const XboxAchievements: Story = { args: { site: 'xboxAchievements' } };

// PlaystationTrophies' guide, with its author and comments
export const PlaystationTrophies: Story = { args: { site: 'playstationTrophies' } };

// A guide read by an older version: no author, comments or votes, so the site's name and no top bar
export const OlderGuide: Story = { args: { site: 'olderGuide' } };

// PSNProfiles' guide, with a video after it, and a second guide to page to
export const PsnProfilesWithVideoAndPages: Story = { args: { site: 'psnProfiles', withVideo: true, paged: true } };
