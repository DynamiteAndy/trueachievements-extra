import { faStar } from '@fortawesome/free-solid-svg-icons/faStar';
import threadPage from '@ta-x-test-views/forum-thread/gta-vi-walkthrough-not-published.html?raw';

import type { ComponentType } from 'preact';
import type { Meta, StoryObj } from 'storybook-preact-rsbuild';

import { Section } from '../section/Section';

import { FontAwesomeIcon } from './FontAwesomeIcon';
import {
  Cart,
  Check,
  ChevronDown,
  Clock,
  Cross,
  Code,
  Hide,
  Loader,
  Moon,
  Pencil,
  Plus,
  Refresh,
  Show,
  Smile,
  Sun,
  Trophy,
  Warning,
  Wrench
} from './icons';

// Every icon, with what shows it
const icons: { name: string; Icon: ComponentType<{ class?: string }>; usedBy: string }[] = [
  { name: 'Show', Icon: Show, usedBy: 'HideableRow, while its row is hidden' },
  { name: 'Hide', Icon: Hide, usedBy: 'HideableRow, while its row is shown' },
  { name: 'Sun', Icon: Sun, usedBy: "The edit walkthrough page's editor theme button" },
  { name: 'Moon', Icon: Moon, usedBy: "The edit walkthrough page's editor theme button" },
  { name: 'ChevronDown', Icon: ChevronDown, usedBy: 'Accordion and CollapseButton' },
  { name: 'Loader', Icon: Loader, usedBy: 'AskLoader, while loading' },
  { name: 'Wrench', Icon: Wrench, usedBy: "The settings menu's button in the header" },
  { name: 'Cart', Icon: Cart, usedBy: "The shopping cart's button in the header" },
  { name: 'Check', Icon: Check, usedBy: 'The add button beside a price, once the item is in the basket' },
  { name: 'Clock', Icon: Clock, usedBy: "The basket, beside a game's completion time" },
  { name: 'Refresh', Icon: Refresh, usedBy: "The basket's retry and refresh buttons" },
  { name: 'Cross', Icon: Cross, usedBy: "The settings menu, the basket, and Extra Guides' links" },
  { name: 'Pencil', Icon: Pencil, usedBy: "Show Owner Progress' and Extra Guides' headers" },
  { name: 'Smile', Icon: Smile, usedBy: "The emoji picker's button" },
  { name: 'Plus', Icon: Plus, usedBy: "Extra Guides' header, for a site that links several pages" },
  { name: 'Code', Icon: Code, usedBy: "The edit walkthrough page's source code button" },
  { name: 'Trophy', Icon: Trophy, usedBy: "The edit walkthrough page's Add Achievement button" },
  { name: 'Warning', Icon: Warning, usedBy: "Extra Guides' guide counts, where a guide is left to choose" }
];

const Gallery = () => (
  <div class="main middle">
    <main />
    <aside>
      <Section colour="purple" title="Icons">
        <table>
          <tbody>
            {icons.map(({ name, Icon, usedBy }) => (
              <tr key={name}>
                <td style={{ width: '2rem', fontSize: '1.5rem' }}>
                  <Icon />
                </td>
                <td>
                  <b>{name}</b>
                  <br />
                  {usedBy}
                </td>
              </tr>
            ))}
            <tr>
              <td style={{ width: '2rem', fontSize: '1.5rem' }}>
                <FontAwesomeIcon icon={faStar} />
              </td>
              <td>
                <b>FontAwesomeIcon</b>
                <br />
                Draws any Font Awesome definition, here its star; every icon above is one
              </td>
            </tr>
          </tbody>
        </table>
      </Section>
    </aside>
  </div>
);

// Every icon in ui/icons, in a side column section in the site's text colour (each draws in currentColor). An icon's
// size is its user's: here each is as tall as the text around it
const meta = {
  title: 'UI/Icons/Icons',
  component: Gallery,
  parameters: { sitePage: threadPage }
} satisfies Meta<typeof Gallery>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllIcons: Story = {};
