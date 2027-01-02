import {
  getGuideLinks,
  isGuidePageLinked,
  linkedGuidePages,
  linkPage,
  setGuideLinks,
  unlinkPages
} from './linked-pages';

describe('game/shared/guide-sites/linked-pages', () => {
  const site = 'gameAchievementsPlaystationTrophiesGuideUrl';
  const mgs2 = 'https://www.playstationtrophies.org/game/metal-gear-solid-2-hd/guide/';
  const mgs3 = 'https://www.playstationtrophies.org/game/metal-gear-solid-3-snake-eater-hd/guide/';
  const massEffect = 'https://www.playstationtrophies.org/game/mass-effect/guide/';

  test("should save and read a game's guide pages", () => {
    setGuideLinks(site, 'Metal-Gear-Solid-HD-Collection', [mgs2, mgs3]);

    expect(getGuideLinks(site, 'Metal-Gear-Solid-HD-Collection')).toEqual([mgs2, mgs3]);
    expect(getGuideLinks(site, 'Mass-Effect')).toEqual([]);
  });

  test('should read the links stored before, in the same format', () => {
    GM_setValue(site, JSON.stringify([['Metal-Gear-Solid-HD-Collection', [mgs2]]]));

    expect(getGuideLinks(site, 'Metal-Gear-Solid-HD-Collection')).toEqual([mgs2]);
  });

  test('should read an address saved by itself, as a tab still running an older version does', () => {
    GM_setValue(site, JSON.stringify([['Mass-Effect', massEffect]]));

    expect(getGuideLinks(site, 'Mass-Effect')).toEqual([massEffect]);

    setGuideLinks(site, 'Mass-Effect', [...getGuideLinks(site, 'Mass-Effect'), mgs2]);
    expect(GM_getValue(site)).toBe(JSON.stringify([['Mass-Effect', [massEffect, mgs2]]]));
  });

  test("should forget the game once its last link is removed, and keep other games'", () => {
    setGuideLinks(site, 'Metal-Gear-Solid-HD-Collection', [mgs2]);
    setGuideLinks(site, 'Mass-Effect', [massEffect]);

    setGuideLinks(site, 'Metal-Gear-Solid-HD-Collection', []);

    expect(GM_getValue(site)).toBe(JSON.stringify([['Mass-Effect', [massEffect]]]));
  });

  test.each([
    { name: "after the site's others", multiple: true, linked: [mgs2, mgs3] },
    { name: 'in place of the one a site takes', multiple: false, linked: [mgs3] }
  ])('should link a guide page $name', ({ multiple, linked }) => {
    setGuideLinks(site, 'Metal-Gear-Solid-HD-Collection', [mgs2]);

    linkPage({ setting: site, multiple }, 'Metal-Gear-Solid-HD-Collection', mgs3);

    expect(getGuideLinks(site, 'Metal-Gear-Solid-HD-Collection')).toEqual(linked);
  });

  test('should leave the links as they are when the guide page is already one of them', () => {
    setGuideLinks(site, 'Metal-Gear-Solid-HD-Collection', [mgs2, mgs3]);

    linkPage({ setting: site, multiple: true }, 'Metal-Gear-Solid-HD-Collection', mgs2);

    expect(getGuideLinks(site, 'Metal-Gear-Solid-HD-Collection')).toEqual([mgs2, mgs3]);
  });

  test("should unlink only the game's guide pages picked, and no other game's", () => {
    setGuideLinks(site, 'Metal-Gear-Solid-HD-Collection', [mgs2, mgs3]);
    setGuideLinks(site, 'Metal-Gear-Solid-3-HD', [mgs3]);

    unlinkPages({ setting: site }, 'Metal-Gear-Solid-HD-Collection', (link) => link === mgs3);

    expect([
      getGuideLinks(site, 'Metal-Gear-Solid-HD-Collection'),
      getGuideLinks(site, 'Metal-Gear-Solid-3-HD')
    ]).toEqual([[mgs2], [mgs3]]);
  });

  test('should tell whether any game links a guide page, as games can share one', () => {
    setGuideLinks(site, 'Metal-Gear-Solid-HD-Collection', [mgs2, mgs3]);
    setGuideLinks(site, 'Metal-Gear-Solid-3-HD', [mgs3]);

    expect([isGuidePageLinked(site, mgs2), isGuidePageLinked(site, mgs3), isGuidePageLinked(site, massEffect)]).toEqual(
      [true, true, false]
    );

    setGuideLinks(site, 'Metal-Gear-Solid-HD-Collection', [mgs2]);
    expect(isGuidePageLinked(site, mgs3)).toBe(true);
    setGuideLinks(site, 'Metal-Gear-Solid-3-HD', []);
    expect(isGuidePageLinked(site, mgs3)).toBe(false);
  });

  test('should list every guide page any game links, on every site, once', () => {
    const xboxSite = 'gameAchievementsXboxAchievementsGuideUrl';
    const xboxMassEffect = 'https://www.xboxachievements.com/game/mass-effect/guide/';
    setGuideLinks(site, 'Metal-Gear-Solid-HD-Collection', [mgs2, mgs3]);
    setGuideLinks(site, 'Metal-Gear-Solid-3-HD', [mgs3]);
    setGuideLinks(xboxSite, 'Mass-Effect', [xboxMassEffect]);

    expect([...linkedGuidePages()].sort()).toEqual([mgs2, mgs3, xboxMassEffect].sort());
  });
});
