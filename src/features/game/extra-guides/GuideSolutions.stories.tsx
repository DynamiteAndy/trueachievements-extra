import { siteMarkup } from '@ta-x-storybook';
import didEverybodySeeThatPage from '@ta-x-test-views/achievement-page/did-everybody-see-that.html?raw';
import noSolutionsPage from '@ta-x-test-views/achievement-page/g-force-agent.html?raw';
import gamertagNationLegoPirates from '@ta-x-test-views/gamertag-nation-guides/lego-pirates.html?raw';
import playstationTrophiesGForceAuthor from '@ta-x-test-views/playstation-trophies-guide/g-force-author.html?raw';
import playstationTrophiesGForce from '@ta-x-test-views/playstation-trophies-guide/g-force.html?raw';
import playstationTrophiesLegoPirates from '@ta-x-test-views/playstation-trophies-guide/lego-pirates.html?raw';
import psnProfilesLegoPirates from '@ta-x-test-views/psnprofiles-guide/lego-pirates.html?raw';
import xboxAchievementsGForce from '@ta-x-test-views/xbox-achievements-guide/g-force.html?raw';
import xboxAchievementsLegoPirates from '@ta-x-test-views/xbox-achievements-guide/lego-pirates.html?raw';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { SitePosts, useShownPosts, type GuideSiteId } from '../shared';

import { shownGuidePost, solutionsList } from './guide-posts';
import { guideSites, type GuideSite } from './guide-sites';

import type { ShownGuide } from './guide-site-links';

const site = (id: GuideSiteId) => guideSites.find((guideSite) => guideSite.id === id) ?? guideSites[0];

// A captured guide page's guide for an achievement, read by its site's own reader, as an import stores it
const shownGuide = (id: GuideSiteId, url: string, html: string, title: string): ShownGuide[] => {
  const guide = site(id)
    .getGuides(new DOMParser().parseFromString(html, 'text/html'), url)
    .find((candidate) => candidate.title === title);

  return guide ? [{ url, guide }] : [];
};

// A site's guides for an achievement, one from each of its linked pages, in link order
const solution = (id: GuideSiteId, title: string, ...linked: [url: string, html: string][]) => {
  const guides = linked.flatMap(([url, html]) => shownGuide(id, url, html, title));

  return guides.length > 0 ? [{ site: site(id), guides }] : [];
};

// Did everybody see that? in LEGO Pirates of the Caribbean, which has solutions; G-Force Agent, which has none
const pages = {
  withSolutions: siteMarkup(didEverybodySeeThatPage),
  noSolutions: siteMarkup(noSolutionsPage)
};

const xboxAchievements = 'https://www.xboxachievements.com/game/g-force/guide/';
const playstationTrophies = 'https://www.playstationtrophies.org/game/g-force/guide/';
// A second PlaystationTrophies page linked for G-Force, so the site has two guides for Distinguished Service Medal: the
// same page captured again, with its guide's author, so the text matches and the left column differs
const playstationTrophiesSecond = 'https://www.playstationtrophies.org/game/g-force/guide/2/';
const legoPirates = {
  xboxAchievements: 'https://www.xboxachievements.com/game/lego-pirates-of-the-caribbean/guide/',
  playstationTrophies: 'https://www.playstationtrophies.org/game/lego-pirates-of-the-caribbean/guide/',
  gamertagNation: 'https://www.gamertagnation.com/game/lego-pirates-of-the-caribbean/guides/',
  psnProfiles: 'https://psnprofiles.com/guide/6221-lego-pirates-of-the-caribbean-trophy-guide'
};

// Each captured achievement page with the guides an import gives it: Did everybody see that? in LEGO Pirates of the
// Caribbean, all four sites' guides at the top of the site's own solutions; G-Force Agent in G-Force, no site
// solutions, so the site's heading and list are added for the guides, after #divDynLb; Distinguished Service Medal in
// G-Force, PlaystationTrophies' guides from two linked pages, paged through one at a time (on G-Force Agent's page, as
// there's no capture of its own; the added heading names it)
const achievements = {
  didEverybodySeeThat: {
    page: pages.withSolutions,
    solutions: [
      ...solution('xbox-achievements', 'Did everybody see that?', [
        legoPirates.xboxAchievements,
        xboxAchievementsLegoPirates
      ]),
      ...solution('playstation-trophies', 'Did everybody see that?', [
        legoPirates.playstationTrophies,
        playstationTrophiesLegoPirates
      ]),
      ...solution('gamertag-nation', 'Did everybody see that?', [
        legoPirates.gamertagNation,
        gamertagNationLegoPirates
      ]),
      ...solution('psnprofiles', 'Did everybody see that?', [legoPirates.psnProfiles, psnProfilesLegoPirates])
    ]
  },
  gForceAgent: {
    page: pages.noSolutions,
    solutions: [
      ...solution('xbox-achievements', 'G-Force Agent', [xboxAchievements, xboxAchievementsGForce]),
      ...solution('playstation-trophies', 'G-Force Agent', [playstationTrophies, playstationTrophiesGForce])
    ]
  },
  distinguishedServiceMedal: {
    page: pages.noSolutions,
    solutions: solution(
      'playstation-trophies',
      'Distinguished Service Medal',
      [playstationTrophies, playstationTrophiesGForce],
      [playstationTrophiesSecond, playstationTrophiesGForceAuthor]
    )
  }
};

type StoryArgs = { achievement: keyof typeof achievements; imported: boolean };

// The section's posts (SiteSection draws them through these): each site's guide at the top of the achievement's
// solutions, one a site at a time with its pagination, the site's heading and list added where it has none
const Solutions = ({ solutions }: { solutions: { site: GuideSite; guides: ShownGuide[] }[] }) => (
  <SitePosts
    sites={solutions.map(({ site: guideSite, guides }) => ({
      id: guideSite.id,
      label: guideSite.label,
      posts: guides.map((guide) => shownGuidePost(guideSite, guide))
    }))}
    noun="guide"
    placeList={() => solutionsList(solutions[0]?.guides[0]?.guide.title ?? '')}
    shownPosts={useShownPosts()}
  />
);

// The achievement page as the site lays it out, then the section's posts, which it puts into the page's solutions. The achievement comes
// from its control, and whether it has guides imported (without, the page shows as the site served it)
const meta = {
  title: 'Game/Extra Guides/GuideSolutions',
  render: ({ achievement, imported }: StoryArgs) => (
    <>
      <div class="main middle" dangerouslySetInnerHTML={{ __html: achievements[achievement].page }} />
      <Solutions solutions={imported ? achievements[achievement].solutions : []} />
    </>
  ),
  // Both pages were captured with the CSS our components use, so are drawn with it
  parameters: {
    sitePage: ({ achievement }: StoryArgs) =>
      achievement === 'didEverybodySeeThat' ? didEverybodySeeThatPage : noSolutionsPage
  },
  args: { achievement: 'didEverybodySeeThat', imported: true },
  argTypes: { achievement: { control: 'inline-radio', options: Object.keys(achievements) } }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AboveSiteSolutions: Story = {};

// One site's several guides for the achievement, paged on to the second by its Next
export const SeveralGuidesFromOneSite: Story = {
  args: { achievement: 'distinguishedServiceMedal' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /^Next .+ guide$/ }));
    await canvas.findByRole('button', { name: /^Previous .+ guide$/ });
  }
};
