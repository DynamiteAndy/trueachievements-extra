import { siteMarkup } from '@ta-x-storybook';
import persianVictoryPage from '@ta-x-test-views/achievement-page/persian-victory.html?raw';
import xboxAchievementsAgeOfEmpires from '@ta-x-test-views/xbox-achievements-guide/age-of-empires-2.html?raw';
import { AskLoader } from '@ta-x-ui';
import { fn } from 'storybook/test';

import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { TabbedSection } from '../../shared';
import { getReseroGuides } from '../guide-pages';
import styles from '../styles';

import type { GuideAchievement, GuideMatch } from '../guide-matching';

import { GuideChoices } from './GuideChoices';

const url = 'https://www.xboxachievements.com/game/age-of-empires-2-definitive-edition/guide/';
// Age of Empires II's two Persian Victory guides on XboxAchievements, the game's and its Return of Rome DLC's (which has
// no guide written), their descriptions taken out: without them nothing tells the two apart
const [first, second] = getReseroGuides(new DOMParser().parseFromString(xboxAchievementsAgeOfEmpires, 'text/html'), url)
  .filter(({ title }) => title === 'Persian Victory')
  .map((guide) => ({ ...guide, description: undefined }));
// Return of Rome's Persian Victory, whose page it is
const achievement: GuideAchievement = {
  id: '392907',
  title: 'Persian Victory',
  description: 'Win a game as the Persians in Return of Rome.'
};
const main = siteMarkup(persianVictoryPage, 'main');

interface StoryArgs {
  match: GuideMatch;
  onPick: (url: string, occurrence: number) => void;
  onUnpick: (url: string) => void;
}

// In XboxAchievements' tab of the side column's Extra Guides section, under its linked pages (left out here), on the
// achievement's page
const meta = {
  title: 'Game/Extra Guides/GuideChoices',
  // Drawn with the page's captured CSS (capture.md)
  parameters: { sitePage: persianVictoryPage },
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
        { guide: second, occurrence: 1 }
      ]
    },
    onPick: fn(),
    onUnpick: fn()
  }
} satisfies Meta<StoryArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

// Two guides sharing the title that nothing tells apart: the game's, with its guide, and Return of Rome's, with none
export const Unsettled: Story = {};

// The user picked one: a way to choose again
export const Picked: Story = { args: { match: { kind: 'found', guide: first, picked: true } } };
