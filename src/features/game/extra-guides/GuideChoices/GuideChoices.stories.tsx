import { siteMarkup } from '@ta-x-storybook';
import combatVeteranPage from '@ta-x-test-views/achievement-page/with-solutions.html?raw';
import xboxAchievementsGForce from '@ta-x-test-views/xbox-achievements-guide/g-force.html?raw';
import { AskLoader } from '@ta-x-ui';
import { fn } from 'storybook/test';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { TabbedSection } from '../../shared';
import { getReseroGuides } from '../guide-pages';
import styles from '../styles';

import type { GuideAchievement, GuideMatch } from '../guide-matching';

import { GuideChoices } from './GuideChoices';

const url = 'https://www.xboxachievements.com/game/g-force/guide/';
// G-Force's captured XboxAchievements guides: two of them given Combat Veteran's title, as a game's achievement and its
// DLC's share one (Age of Empires II's Persian Victory), the second with no guide
const [first, second] = getReseroGuides(new DOMParser().parseFromString(xboxAchievementsGForce, 'text/html'), url).map(
  (guide) => ({ ...guide, title: 'Combat Veteran' })
);
const achievement: GuideAchievement = { id: '34853', title: 'Combat Veteran', description: 'Defeat 1000 enemies' };
const main = siteMarkup(combatVeteranPage, 'main');

interface StoryArgs {
  match: GuideMatch;
  onPick: (url: string, occurrence: number) => void;
  onUnpick: (url: string) => void;
}

// In XboxAchievements' tab of the side column's Extra Guides section, under its linked pages (left out here), on the
// achievement's page
const meta = {
  title: 'Game/Extra Guides/GuideChoices',
  render: ({ match, onPick, onUnpick }: StoryArgs) => (
    <div class="main middle">
      <main dangerouslySetInnerHTML={{ __html: main }} />
      <aside>
        <TabbedSection
          class={styles.importGuides}
          selected="xbox-achievements"
          onSelect={() => undefined}
          tabs={[
            {
              id: 'xbox-achievements',
              label: 'Xbox Achievements',
              content: (
                <AskLoader status="loaded">
                  <GuideChoices
                    site="XboxAchievements"
                    achievement={achievement}
                    matches={[{ url, match }]}
                    onPick={onPick}
                    onUnpick={onUnpick}
                  />
                </AskLoader>
              )
            }
          ]}
        />
      </aside>
    </div>
  ),
  args: {
    match: {
      kind: 'unsettled',
      candidates: [
        { guide: first, occurrence: 0 },
        { guide: { ...second, guide: '', description: undefined }, occurrence: 1 }
      ]
    },
    onPick: fn(),
    onUnpick: fn()
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

// Two guides sharing the title that nothing tells apart: one with its description and guide, one with neither
export const Unsettled: Story = {};

// The user picked one: a way to choose again
export const Picked: Story = { args: { match: { kind: 'found', guide: first, picked: true } } };
