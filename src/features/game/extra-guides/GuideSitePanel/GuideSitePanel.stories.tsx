import { callAll } from '@ta-x-lib';
import { GamesRegex } from '@ta-x-site';
import { fakeImportTabs, siteMarkup } from '@ta-x-storybook';
import combatVeteranPage from '@ta-x-test-views/achievement-page/with-solutions.html?raw';
import playstationTrophiesGForce from '@ta-x-test-views/playstation-trophies-guide/g-force.html?raw';
import xboxAchievementsGForce from '@ta-x-test-views/xbox-achievements-guide/g-force.html?raw';
import { AskLoader } from '@ta-x-ui';
import { fn } from 'storybook/test';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { setGuideLinks, TabbedSection, type GuideLink, type GuideSiteId } from '../../shared';
import { gameLink } from '../guide-site-links';
import { guideSites } from '../guide-sites';
import { handOverImportedGuides, importedGuides, importedGuidesKey } from '../imported-guides';
import styles from '../styles';

import { GuideSitePanel } from './GuideSitePanel';

const site = (id: GuideSiteId) => guideSites.find((guideSite) => guideSite.id === id) ?? guideSites[0];

// G-Force's captured guide pages, each read by its site's own reader as an import reads it
const guidePages = {
  xboxAchievements: {
    site: 'xbox-achievements',
    url: 'https://www.xboxachievements.com/game/g-force/guide/',
    html: xboxAchievementsGForce
  },
  playstationTrophies: {
    site: 'playstation-trophies',
    url: 'https://www.playstationtrophies.org/game/g-force/guide/',
    html: playstationTrophiesGForce
  }
} satisfies Record<string, { site: GuideSiteId; url: string; html: string }>;

type GuidePage = keyof typeof guidePages;

const guidesOn = (page: GuidePage) => {
  const { site: id, url, html } = guidePages[page];

  return site(id).getGuides(new DOMParser().parseFromString(html, 'text/html'), url);
};

// Combat Veteran in G-Force: the achievement page's main (the panel reads the game from its link)
const main = siteMarkup(combatVeteranPage, 'main');
const page = new DOMParser().parseFromString(combatVeteranPage, 'text/html');
const game = GamesRegex.Extract.gameName(page.querySelector<HTMLAnchorElement>(gameLink)?.href ?? '');

interface StoryArgs {
  site: GuideSiteId;
  // The guide pages the game links, and the ones of those whose guides were imported
  linked: GuidePage[];
  imported: GuidePage[];
  // Whether the guide tab an import opens hands its guides over, or never answers (the site wants a bot check)
  guideTabAnswers: boolean;
  onLinks: () => void;
}

const linkOf = (key: GuidePage, imported: GuidePage[]): GuideLink => ({
  url: importedGuidesKey(guidePages[key].url),
  guides: imported.includes(key) ? guidesOn(key).length : null,
  importing: false
});

// The site's tab in the side column's Extra Guides section, as ImportGuides shows it (in a loaded ask loader), on the
// achievement's page
const meta = {
  title: 'Game/Extra Guides/GuideSitePanel',
  render: ({ site: id, linked, imported, onLinks }: StoryArgs) => {
    const guideSite = site(id);

    return (
      <div class="main middle">
        <main dangerouslySetInnerHTML={{ __html: main }} />
        <aside>
          <TabbedSection
            class={styles.importGuides}
            selected={id}
            onSelect={() => undefined}
            tabs={[
              {
                id,
                label: guideSite.label,
                content: (
                  <AskLoader status="loaded">
                    <GuideSitePanel
                      site={guideSite}
                      initialLinks={linked.map((key) => linkOf(key, imported))}
                      onLinks={onLinks}
                    />
                  </AskLoader>
                )
              }
            ]}
          />
        </aside>
      </div>
    );
  },
  // The game's stored links and imported guides as the story starts, with the guide tab an import opens, and all put
  // back after. Guides not imported are cleared too: IndexedDB outlives a reload, which runs no story's put back
  beforeEach: async ({ args: { linked, imported, guideTabAnswers } }) => {
    guideSites.forEach((guideSite) =>
      setGuideLinks(
        guideSite.setting,
        game,
        linked
          .filter((key) => guidePages[key].site === guideSite.id)
          .map((key) => importedGuidesKey(guidePages[key].url))
      )
    );
    await Promise.all(
      (Object.keys(guidePages) as GuidePage[]).map((key) =>
        imported.includes(key)
          ? importedGuides.set(importedGuidesKey(guidePages[key].url), guidesOn(key))
          : importedGuides.delete(importedGuidesKey(guidePages[key].url))
      )
    );

    const putTabsBack = fakeImportTabs((url) => {
      const key = (Object.keys(guidePages) as GuidePage[]).find(
        (candidate) => importedGuidesKey(guidePages[candidate].url) === importedGuidesKey(url)
      );

      return key && guideTabAnswers ? () => handOverImportedGuides(url, guidesOn(key)) : undefined;
    });

    return () =>
      callAll([
        putTabsBack,
        () => guideSites.forEach((guideSite) => setGuideLinks(guideSite.setting, game, [])),
        () => Object.values(guidePages).forEach(({ url }) => void importedGuides.delete(importedGuidesKey(url)))
      ]);
  },
  args: {
    site: 'playstation-trophies',
    linked: ['playstationTrophies'],
    imported: ['playstationTrophies'],
    guideTabAnswers: true,
    onLinks: fn()
  },
  argTypes: {
    site: { control: 'inline-radio', options: guideSites.map(({ id }) => id) },
    linked: { control: 'check', options: Object.keys(guidePages) },
    imported: { control: 'check', options: Object.keys(guidePages) }
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

// The game's guide page with its guides read: its links are handed up (onLinks). The site, the game's
// linked pages and those already imported come from the controls: a page linked and not imported offers Import, and
// with nothing linked (for the site shown) it asks for the game's guide page
export const Imported: Story = {};

const addXboxAchievementsPage: NonNullable<Story['play']> = async ({ canvas, userEvent }) => {
  await userEvent.type(
    canvas.getByRole('textbox', { name: site('xbox-achievements').askLabel }),
    guidePages.xboxAchievements.url
  );
  await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
};

// A guide page added: its guides read in the guide tab, which hasn't answered yet
export const AddedImporting: Story = {
  args: { site: 'xbox-achievements', linked: [], imported: [], guideTabAnswers: false },
  play: addXboxAchievementsPage
};

// A guide page added, and its guides handed over by the guide tab
export const AddedAndImported: Story = {
  args: { site: 'xbox-achievements', linked: [], imported: [] },
  play: addXboxAchievementsPage
};

// A guide page added whose guides were read before (visited, or linked by another game): no tab is opened
export const AddedAlreadyImported: Story = {
  args: { site: 'xbox-achievements', linked: [], imported: ['xboxAchievements'] },
  play: addXboxAchievementsPage
};

// An address that isn't one of the site's guide pages: the field keeps it, to fix
export const NotAGuidePage: Story = {
  args: { site: 'xbox-achievements', linked: [], imported: [] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByRole('textbox', { name: site('xbox-achievements').askLabel }),
      guidePages.playstationTrophies.url
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
  }
};

// A site that links several pages: + opens the field to add another
export const AddingAnother: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: `Add a ${site('playstation-trophies').guide.name} guide page` })
    );
  }
};

// A site that links one page per game: the pencil opens the field to change it
export const ChangingTheLink: Story = {
  args: { site: 'xbox-achievements', linked: ['xboxAchievements'], imported: ['xboxAchievements'] },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: `Change the ${site('xbox-achievements').guide.name} guide page` })
    );
  }
};

// The last link removed: it asks again
export const Removed: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /^Remove / }));
  }
};
