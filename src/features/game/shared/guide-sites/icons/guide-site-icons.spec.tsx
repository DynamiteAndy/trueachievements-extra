import { find, mountInPage } from '@ta-x-test';

import type { FunctionComponent } from 'preact';

import { GamertagNationIcon } from './GamertagNationIcon';
import { PlaystationTrophiesIcon } from './PlaystationTrophiesIcon';
import { PsnProfilesIcon } from './PsnProfilesIcon';
import { TrueAchievementsIcon } from './TrueAchievementsIcon';
import { TrueSteamAchievementsIcon } from './TrueSteamAchievementsIcon';
import { TrueTrophiesIcon } from './TrueTrophiesIcon';
import { XboxAchievementsIcon } from './XboxAchievementsIcon';

describe('game/shared/guide-sites/icons (the guide site logos)', () => {
  // Mounted, as the feature does: rendering to a string would also accept camelCase attributes that SVG ignores
  const render = (Icon: FunctionComponent<{ class?: string }>): SVGSVGElement =>
    mountInPage(<Icon class="ta-x-icon" />).container.firstElementChild as SVGSVGElement;

  test.each([
    { name: 'XboxAchievements', Icon: XboxAchievementsIcon, viewBox: '0 0 62 62' },
    { name: 'PlaystationTrophies', Icon: PlaystationTrophiesIcon, viewBox: '0 0 62 62' },
    { name: 'GamertagNation', Icon: GamertagNationIcon, viewBox: '0 0 225 225' },
    { name: 'PSNProfiles', Icon: PsnProfilesIcon, viewBox: '0 0 500 500' },
    { name: 'TrueAchievements', Icon: TrueAchievementsIcon, viewBox: '-37.1 -37.1 521.2 521.2' },
    { name: 'TrueTrophies', Icon: TrueTrophiesIcon, viewBox: '0 0 560 560' },
    { name: 'TrueSteamAchievements', Icon: TrueSteamAchievementsIcon, viewBox: '0 0 512 512' }
  ])("should render $name's logo as an SVG with the given classes", ({ Icon, viewBox }) => {
    const svg = render(Icon);

    expect([svg.tagName.toLowerCase(), svg.getAttribute('class'), svg.getAttribute('viewBox')]).toEqual([
      'svg',
      'ta-x-icon',
      viewBox
    ]);
    // Beside the site's name, so only decoration
    expect(svg.getAttribute('aria-hidden')).toBe('true');
  });

  test.each([
    { name: 'XboxAchievements', Icon: XboxAchievementsIcon },
    { name: 'PlaystationTrophies', Icon: PlaystationTrophiesIcon }
  ])("should give each of $name's logos a gradient of its own, so two on a page don't share an id", ({ Icon }) => {
    const gradients = [render(Icon), render(Icon)].map((svg) => {
      const { id } = find('linearGradient', svg);
      expect(find('[fill^="url("]', svg).getAttribute('fill')).toBe(`url(#${id})`);

      return id;
    });

    expect(gradients[0]).not.toBe(gradients[1]);
  });

  test("should give each of TrueTrophies' logos gradients of its own, so two on a page don't share an id", () => {
    const ids = [render(TrueTrophiesIcon), render(TrueTrophiesIcon)].flatMap((svg) => {
      const gradients = [find('radialGradient', svg).id, find('linearGradient', svg).id];
      const fills = [...svg.querySelectorAll('[fill^="url("]')].map((path) => path.getAttribute('fill'));
      expect(fills).toEqual(gradients.map((id) => `url(#${id})`));

      return gradients;
    });

    expect(new Set(ids).size).toBe(4);
  });

  test("should draw each site's own logo", () => {
    const xbox = render(XboxAchievementsIcon);
    expect(find('stop', xbox).getAttribute('stop-color')).toBe('#03BF2D');
    expect(find('g', xbox).getAttribute('fill-rule')).toBe('evenodd');

    const playstation = render(PlaystationTrophiesIcon);
    expect(find('stop', playstation).getAttribute('stop-color')).toBe('#09489B');
    expect(find('path', playstation).getAttribute('fill-rule')).toBe('nonzero');

    // A circle like the other guide sites' logos, with GTN drawn as rounded strokes rather than text
    const gamertagNation = render(GamertagNationIcon);
    expect(find('circle', gamertagNation).getAttribute('fill')).toBe('#363B40');
    expect(gamertagNation.querySelector('text')).toBeNull();
    expect(gamertagNation.querySelectorAll('g[stroke="#FFFFFF"] path')).toHaveLength(3);
    expect(find('line', gamertagNation).getAttribute('stroke-width')).toBe('15');

    // The ring's lime quarter, with "ta" drawn as strokes rather than text
    const trueAchievements = render(TrueAchievementsIcon);
    expect(find('circle', trueAchievements).getAttribute('fill')).toBe('#000');
    expect(find('path', trueAchievements).getAttribute('fill')).toBe('#C1F800');
    expect(trueAchievements.querySelector('text')).toBeNull();
    const letters = find('path[stroke]', trueAchievements);
    expect(
      ['stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'].map((name) => letters.getAttribute(name))
    ).toEqual(['#D1D1D1', '17.5', 'round', 'round']);

    const trueTrophies = render(TrueTrophiesIcon);
    expect(find('path', trueTrophies).getAttribute('fill')).toBe('#0167AC');
    expect(find('radialGradient stop', trueTrophies).getAttribute('stop-color')).toBe('#4EC6F2');
    const shine = find('linearGradient stop', trueTrophies);
    expect([shine.getAttribute('stop-color'), shine.getAttribute('stop-opacity')]).toEqual(['#F9F9FC', '0']);

    // T, S and A traced as shapes rather than text
    const trueSteamAchievements = render(TrueSteamAchievementsIcon);
    expect(find('circle', trueSteamAchievements).getAttribute('fill')).toBe('#090909');
    expect(trueSteamAchievements.querySelector('text')).toBeNull();
    expect(find('path', trueSteamAchievements).getAttribute('fill-rule')).toBe('evenodd');
  });
});
