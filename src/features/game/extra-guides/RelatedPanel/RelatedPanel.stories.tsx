import { fn } from 'storybook/test';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { TabbedSection } from '../../shared';
import { relatedSites, type RelatedRow, type RelatedSiteId } from '../related-guides';
import styles from '../styles';

import { RelatedPanel, type RelatedLink, type RelatedLinks, type RelatedPanelProps } from './RelatedPanel';

const site = (id: RelatedSiteId) => relatedSites.find((related) => related.id === id) ?? relatedSites[0];

// Grand Theft Auto V's "A Friendship Resurrected" on its other versions, as its Related rows list them
const versions: Record<RelatedSiteId, RelatedRow[]> = {
  trueachievements: [
    {
      site: 'trueachievements',
      href: 'https://www.trueachievements.com/a184427/a-friendship-resurrected-achievement',
      name: 'Grand Theft Auto V (Xbox 360)',
      guides: 3
    },
    {
      site: 'trueachievements',
      href: 'https://www.trueachievements.com/a227474/a-friendship-resurrected-achievement',
      name: 'Grand Theft Auto V (Xbox One)',
      guides: 2
    }
  ],
  truetrophies: [
    {
      site: 'truetrophies',
      href: 'https://www.truetrophies.com/a228466/a-friendship-resurrected-trophy',
      name: 'Grand Theft Auto V (PS4)',
      guides: 1
    }
  ],
  truesteamachievements: [
    {
      site: 'truesteamachievements',
      href: 'https://truesteamachievements.com/a79027/a-friendship-resurrected-achievement',
      name: 'Grand Theft Auto V (PC)',
      guides: 1
    }
  ]
};

const guide = { title: 'A Friendship Resurrected', href: '', guide: '<p>Guide</p>' };

// Each version's row in a state, from not imported to imported (a slow one says where to look, a waiting one is queued
// behind another of the site's imports, and a failed one read nothing)
const linkStates = {
  notImported: {},
  importing: { importing: true },
  importingSlowly: { importing: true, slow: true },
  waiting: { importing: true, waiting: true },
  failed: { failed: true },
  imported: { read: [guide] }
} satisfies Record<string, Partial<RelatedLink>>;

// The versions' own state: read, still being read, couldn't be read, or none with guides
const rowStates = ['read', 'reading', 'unread', 'none'] as const;

type StoryArgs = Pick<RelatedPanelProps, 'onImport' | 'onRemove'> & {
  site: RelatedSiteId;
  rows: (typeof rowStates)[number];
  links: keyof typeof linkStates;
};

// In the side column's Extra Guides section, in the sister site's tab, as ImportGuides mounts it. The site, its versions
// and their imports' state come from the controls: TrueAchievements' versions are fetched, so it says nothing of a tab
const meta = {
  title: 'Game/Extra Guides/RelatedPanel',
  render: ({ site: id, rows, links, onImport, onRemove }: StoryArgs) => {
    const related = site(id);
    const shown = rows === 'none' ? [] : versions[id];
    const relatedLinks: RelatedLinks = Object.fromEntries(
      shown.map(({ href }) => [href, { url: href, importing: false, read: null, ...linkStates[links] }])
    );

    return (
      <div class="main middle">
        <main />
        <aside>
          <TabbedSection
            class={styles.importGuides}
            tabs={[
              {
                id: related.id,
                label: related.label,
                content: (
                  <RelatedPanel
                    site={related}
                    rows={rows === 'reading' || rows === 'unread' ? null : shown}
                    unread={rows === 'unread'}
                    links={relatedLinks}
                    onImport={onImport}
                    onRemove={onRemove}
                  />
                )
              }
            ]}
            selected={related.id}
            onSelect={() => undefined}
          />
        </aside>
      </div>
    );
  },
  args: {
    site: 'truetrophies',
    rows: 'read',
    links: 'notImported',
    onImport: fn(),
    onRemove: fn()
  },
  argTypes: {
    site: { control: 'inline-radio', options: relatedSites.map(({ id }) => id) },
    rows: { control: 'inline-radio', options: rowStates },
    links: { control: 'select', options: Object.keys(linkStates) }
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NotImported: Story = {};

// An import from a sister site's page, read in a new tab
export const Importing: Story = {
  args: { links: 'importing' }
};

export const Imported: Story = {
  args: { site: 'trueachievements', links: 'imported' }
};
