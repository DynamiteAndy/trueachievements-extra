import { AskLoader } from '@ta-x-ui';
import { fn } from 'storybook/test';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { guideSites, type GuideSite } from '../../../extra-guides/guide-sites';
import { guidesStatus } from '../../../extra-guides/ImportGuides/ImportGuides';
import styles from '../../../extra-guides/styles';
import { TabbedSection } from '../TabbedSection';

import type { GuideSiteId } from '../site-pages';

import { GuideLinks, type GuideLink, type GuideLinksProps } from './GuideLinks';

const site = (id: GuideSiteId): GuideSite => guideSites.find((guideSite) => guideSite.id === id) ?? guideSites[0];

// A site's props as Extra Guides' section passes them
const siteArgs = (id: GuideSiteId) => {
  const { guide, multiple, summary, askInformation, askLabel } = site(id);

  return { site: guide.name, multiple: multiple ?? false, summary, askInformation, askLabel };
};

// Metal Gear Solid HD Edition's games on PlaystationTrophies, which links several pages
const mgs2 = 'https://www.playstationtrophies.org/game/metal-gear-solid-2-hd/guide/';
const mgs3 = 'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/guide/';
// Its page on XboxAchievements, which links one page per game
const mgsCollection = 'https://www.xboxachievements.com/game/metal-gear-solid-hd-collection/guide/';

// The game's links in each state, from not imported to imported (the slow one says where to look, a waiting one is
// queued behind another of the site's imports, and a failed one read nothing)
const linkStates = {
  none: [],
  notImported: [{ url: mgs2, guides: null, importing: false }],
  importing: [{ url: mgs2, guides: null, importing: true }],
  importingSlowly: [{ url: mgs2, guides: null, importing: true, slow: true }],
  waiting: [
    { url: mgs2, guides: null, importing: true },
    { url: mgs3, guides: null, importing: true, waiting: true }
  ],
  failed: [{ url: mgs2, guides: null, importing: false, failed: true }],
  imported: [
    { url: mgs2, guides: 46, importing: false },
    { url: mgs3, guides: 1, importing: false }
  ],
  importingBesideImported: [
    { url: mgs2, guides: 46, importing: false },
    { url: mgs3, guides: null, importing: true }
  ],
  onePageImported: [{ url: mgsCollection, guides: 12, importing: false }]
} satisfies Record<string, GuideLink[]>;

type StoryArgs = Pick<GuideLinksProps<GuideLink>, 'onAdd' | 'onRemove' | 'onImport'> & {
  site: GuideSiteId;
  links: keyof typeof linkStates;
};

// In the side column's Extra Guides section, in the site's tab and its loaded ask loader, as ImportGuides mounts it.
// The site and its links' state come from the controls: a site that links one page per game (XboxAchievements) has a
// pencil in its header that changes the link, where the others' + adds one
const meta = {
  title: 'Game/Shared/GuideLinks',
  render: ({ site: id, links, ...handlers }: StoryArgs) => {
    const tab = site(id);

    return (
      <div class="main middle">
        <main />
        <aside>
          <TabbedSection
            class={styles.importGuides}
            tabs={[
              {
                id: tab.id,
                label: tab.label,
                content: (
                  <AskLoader status="loaded">
                    <GuideLinks {...siteArgs(id)} {...handlers} links={linkStates[links]} status={guidesStatus} />
                  </AskLoader>
                )
              }
            ]}
            selected={tab.id}
            onSelect={() => undefined}
          />
        </aside>
      </div>
    );
  },
  args: {
    site: 'playstation-trophies',
    links: 'imported',
    onAdd: fn(() => true),
    onRemove: fn(),
    onImport: fn()
  },
  argTypes: {
    site: { control: 'inline-radio', options: guideSites.map(({ id }) => id) },
    links: { control: 'select', options: Object.keys(linkStates) }
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Imported: Story = {};

// Another page being added: + opens the field, which takes the focus
export const Adding: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: `Add a ${site('playstation-trophies').guide.name} guide page` })
    );
  }
};

// The page being changed: the pencil opens the field
export const Changing: Story = {
  args: { site: 'xbox-achievements', links: 'onePageImported' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: `Change the ${site('xbox-achievements').guide.name} guide page` })
    );
  }
};
