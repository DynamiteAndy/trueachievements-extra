import achievementPage from '@ta-x-test-views/achievement-page/with-solutions.html?raw';
import gamertagNationGears from '@ta-x-test-views/gamertag-nation-guides/gears-of-war.html?raw';
import gamertagNationLegoPirates from '@ta-x-test-views/gamertag-nation-guides/lego-pirates.html?raw';
import playstationTrophiesGForce from '@ta-x-test-views/playstation-trophies-guide/g-force-author.html?raw';
import psnProfilesTunic from '@ta-x-test-views/psnprofiles-guide/tunic.html?raw';
import xboxAchievementsGears from '@ta-x-test-views/xbox-achievements-guide/gears-of-war.html?raw';
import { useLayoutEffect, useRef } from 'preact/hooks';

import type { ComponentProps } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { guideSites } from '../guide-sites';

import type { GuideSiteId } from '../../shared';

import { AchievementGuideSolution } from './AchievementGuideSolution';

type Props = ComponentProps<typeof AchievementGuideSolution>;

// The site's first solution on a captured achievement page (Combat Veteran in G-Force), to compare ours with
const siteSolution = new DOMParser()
  .parseFromString(achievementPage, 'text/html')
  .querySelector('ul.posts > li.solution');

// A guide site's solution for an achievement, as ImportedSolutions passes it: the site's name, logo and info, and its
// guide read from a captured guide page by the site's own reader, with its author and its comments or votes
const solutionFrom = (id: GuideSiteId, url: string, html: string, title: string): Props => {
  const site = guideSites.find((guideSite) => guideSite.id === id) ?? guideSites[0];
  const guide = site
    .getGuides(new DOMParser().parseFromString(html, 'text/html'), url)
    .find((candidate) => candidate.title === title);

  return {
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

// At the top of the achievement's solutions, as ImportedSolutions adds it, with the site's own solution after it: a
// copy of the captured element, put into the list as the site's markup is
const Solutions = (props: Props) => {
  const list = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const copy = siteSolution && document.importNode(siteSolution, true);
    if (copy) {
      list.current?.append(copy);
    }

    return () => copy?.remove();
  }, []);

  return (
    <div class="main middle">
      <main>
        <ul ref={list} class="posts">
          <AchievementGuideSolution {...props} />
        </ul>
      </main>
    </div>
  );
};

// Each site's guide for an achievement, with its author: Inconceivable! in Gears of War (Gamertag Nation, its member and
// votes), Prison Breakout in Gears of War (XboxAchievements, its comments), Distinguished Service Medal in G-Force
// (PlaystationTrophies), A Stick! in Tunic (PSNProfiles, its pictures and PlayStation buttons); and Did everybody see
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
  )
};

// One of the guide sites' videos, which YouTubeVideo plays like the site's own (no captured guide page kept its
// videos: the placeholder is the one the guide page specs read)
const video = '<p><div class="lazyYT" data-youtube-id="o0Qif-aGLIM"></div></p>';

export type StoryArgs = { site: keyof typeof guides; withVideo: boolean; paged: boolean };

// The site's guide comes from its control, whether a video follows it, and whether the site has several guides for the
// achievement (its pagination, on the first; ImportedSolutions pages through them)
const meta = {
  title: 'Game/Extra Guides/AchievementGuideSolution',
  render: ({ site, withVideo, paged }: StoryArgs) => {
    const props = guides[site];

    return (
      <Solutions
        {...props}
        guide={withVideo ? `${props.guide}${video}` : props.guide}
        pagination={paged ? { page: 0, pages: 2, onPage: () => undefined } : undefined}
      />
    );
  },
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
