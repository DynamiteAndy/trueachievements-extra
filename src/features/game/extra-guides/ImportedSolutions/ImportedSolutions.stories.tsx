import { siteMarkup } from '@ta-x-storybook';
import legoPiratesPage from '@ta-x-test-views/achievement-page/lego-pirates.html?raw';
import noSolutionsPage from '@ta-x-test-views/achievement-page/old-video-player.html?raw';
import withSolutionsPage from '@ta-x-test-views/achievement-page/with-solutions.html?raw';
import gamertagNationLegoPirates from '@ta-x-test-views/gamertag-nation-guides/lego-pirates.html?raw';
import playstationTrophiesGForceAuthor from '@ta-x-test-views/playstation-trophies-guide/g-force-author.html?raw';
import playstationTrophiesGForce from '@ta-x-test-views/playstation-trophies-guide/g-force.html?raw';
import xboxAchievementsGForce from '@ta-x-test-views/xbox-achievements-guide/g-force.html?raw';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { guideSites } from '../guide-sites';

import type { GuideSiteId } from '../../shared';
import type { ShownGuide } from '../guide-site-links';

import { ImportedSolutions } from './ImportedSolutions';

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

// Combat Veteran in G-Force, which has solutions; G-Force Agent, which has none; Did everybody see that? in LEGO Pirates
// of the Caribbean
const pages = {
  withSolutions: siteMarkup(withSolutionsPage),
  noSolutions: siteMarkup(noSolutionsPage),
  legoPirates: siteMarkup(legoPiratesPage)
};

const xboxAchievements = 'https://www.xboxachievements.com/game/g-force/guide/';
const playstationTrophies = 'https://www.playstationtrophies.org/game/g-force/guide/';
// A second PlaystationTrophies page linked for G-Force, so the site has two guides for Distinguished Service Medal: the
// same page captured again, with its guide's author, so the text matches and the left column differs
const playstationTrophiesSecond = 'https://www.playstationtrophies.org/game/g-force/guide/2/';
const gamertagNation = 'https://www.gamertagnation.com/game/lego-pirates-of-the-caribbean/guides/';

// Each captured achievement page with the guides an import gives it: Combat Veteran in G-Force, two sites' guides
// at the top of the site's own solutions; Did everybody see that? in LEGO Pirates of the Caribbean, Gamertag Nation's
// guide; G-Force Agent in G-Force, no site solutions, so the site's heading and list are added for the guides, after
// its old video player; Distinguished Service Medal in G-Force, PlaystationTrophies' guides from two linked pages,
// paged through one at a time (on G-Force Agent's page, as there's no capture of its own; the added heading names it)
const achievements = {
  combatVeteran: {
    page: pages.withSolutions,
    solutions: [
      ...solution('xbox-achievements', 'Combat Veteran', [xboxAchievements, xboxAchievementsGForce]),
      ...solution('playstation-trophies', 'Combat Veteran', [playstationTrophies, playstationTrophiesGForce])
    ]
  },
  didEverybodySeeThat: {
    page: pages.legoPirates,
    solutions: solution('gamertag-nation', 'Did everybody see that?', [gamertagNation, gamertagNationLegoPirates])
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

// The achievement page as the site lays it out, then the controller, which ImportGuides renders beside the Extra Guides
// section: it puts the guides into the page's solutions. The achievement comes from its control, and whether it has
// guides imported (without, the page shows as the site served it)
const meta = {
  title: 'Game/Extra Guides/ImportedSolutions',
  render: ({ achievement, imported }: StoryArgs) => (
    <>
      <div class="main middle" dangerouslySetInnerHTML={{ __html: achievements[achievement].page }} />
      <ImportedSolutions solutions={imported ? achievements[achievement].solutions : []} />
    </>
  ),
  args: { achievement: 'combatVeteran', imported: true },
  argTypes: { achievement: { control: 'inline-radio', options: Object.keys(achievements) } }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AboveSiteSolutions: Story = {};

// One site's several guides for the achievement, paged on to the second by its Next
export const SeveralGuidesFromOneSite: Story = {
  args: { achievement: 'distinguishedServiceMedal' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Next guide' }));
    await canvas.findByRole('button', { name: 'Previous guide' });
  }
};
